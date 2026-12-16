import asyncio
from datetime import datetime, timedelta, timezone

from app.clients.user_client import UserServiceClient
from app.config import settings
from app.models.campaign import (
    CampaignCreate,
    CampaignInDB,
    CampaignResponse,
    CampaignStatus,
    CampaignUpdate,
    ExecutionProgress,
    ExecutionRecord,
    RecipientPreviewResponse,
    TriggerResult,
    TriggerStartResponse,
)
from app.repositories.campaign_repository import (
    CampaignNotFoundError,
    CampaignRepository,
)
from app.services.email_service import EmailService
from app.services.unsubscribe_service import UnsubscribeService
from app.utils.logger import logger


class CampaignConflictError(Exception):
    """Raised when campaign state conflicts with requested operation."""

    pass


class CampaignService:
    _background_tasks: set[asyncio.Task] = set()

    @staticmethod
    def _normalize_datetime(value: datetime) -> datetime:
        """Normalize datetimes to timezone-aware UTC."""
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)

    @staticmethod
    def _estimate_rate_per_second() -> float:
        avg_delay = (settings.RATE_LIMIT_MIN_DELAY + settings.RATE_LIMIT_MAX_DELAY) / 2
        if avg_delay <= 0:
            return 0
        return 1 / avg_delay

    @classmethod
    def _estimate_delivery_seconds(cls, total_recipients: int) -> int:
        if total_recipients <= 0:
            return 0
        rate_per_second = cls._estimate_rate_per_second()
        if rate_per_second <= 0:
            return 0
        return int((total_recipients / rate_per_second) + 0.999)

    @classmethod
    async def create_campaign(cls, data: CampaignCreate) -> str:
        """Create a new campaign and return its ID."""
        campaign_id = await CampaignRepository.create(data)
        logger.info(
            "Campaign created",
            campaign_id=campaign_id,
            scheduled_sends=len(data.scheduled_sends),
        )
        return campaign_id

    @classmethod
    async def _recover_stale_in_progress(cls, campaign_id: str) -> CampaignInDB | None:
        """If a run is stuck in in_progress, mark failed and clear progress."""
        campaign = await CampaignRepository.get_by_id(campaign_id)
        if campaign is None:
            return None
        if not (
            settings.STALE_IN_PROGRESS_MINUTES > 0
            and campaign.status == CampaignStatus.IN_PROGRESS
            and campaign.current_progress is not None
            and not campaign.current_progress.is_complete
        ):
            return campaign

        started = cls._normalize_datetime(campaign.current_progress.started_at)
        age = datetime.now(timezone.utc) - started
        if age <= timedelta(minutes=settings.STALE_IN_PROGRESS_MINUTES):
            return campaign

        logger.warning(
            "Clearing stale in_progress campaign",
            campaign_id=campaign_id,
            age_minutes=round(age.total_seconds() / 60, 1),
        )
        await CampaignRepository.update_status(campaign_id, CampaignStatus.FAILED)
        await CampaignRepository.clear_progress(campaign_id)
        return await CampaignRepository.get_by_id(campaign_id)

    @classmethod
    async def get_campaign(cls, campaign_id: str) -> CampaignResponse | None:
        """Get a campaign by ID."""
        campaign = await cls._recover_stale_in_progress(campaign_id)
        if campaign is None:
            return None
        return CampaignResponse.from_db(campaign)

    @classmethod
    async def get_campaign_progress(cls, campaign_id: str) -> ExecutionProgress:
        """Get execution progress for a campaign."""
        campaign = await cls._recover_stale_in_progress(campaign_id)
        if campaign is None:
            raise CampaignNotFoundError(f"Campaign not found: {campaign_id}")

        response = CampaignResponse.from_db(campaign)

        if response.current_progress:
            return response.current_progress

        if response.executions:
            last = response.executions[-1]
            return ExecutionProgress(
                total_recipients=last.sent_count + last.failed_count,
                sent_count=last.sent_count,
                failed_count=last.failed_count,
                started_at=last.started_at,
                is_complete=True,
            )

        return ExecutionProgress(
            total_recipients=0,
            sent_count=0,
            failed_count=0,
            started_at=response.created_at,
            is_complete=True,
        )

    @classmethod
    async def update_campaign(
        cls, campaign_id: str, data: CampaignUpdate
    ) -> CampaignResponse:
        """Update a campaign."""
        campaign = await CampaignRepository.get_by_id(campaign_id)
        if campaign is None:
            raise CampaignNotFoundError(f"Campaign not found: {campaign_id}")

        if campaign.status in (
            CampaignStatus.COMPLETED,
            CampaignStatus.PARTIALLY_COMPLETED,
        ):
            raise ValueError("Cannot update a completed campaign")

        updated = await CampaignRepository.update(campaign_id, data)
        return CampaignResponse.from_db(updated)

    @classmethod
    async def list_campaigns(
        cls, limit: int = 20, offset: int = 0
    ) -> list[CampaignResponse]:
        """List recent campaigns."""
        campaigns = await CampaignRepository.list_recent(limit=limit, offset=offset)
        return [CampaignResponse.from_db(c) for c in campaigns]

    @classmethod
    async def execute_campaign(
        cls,
        campaign_id: str,
        scheduled_time: datetime | None = None,
        unsubscribe_url_base: str = "",
        prefetched_emails: list[str] | None = None,
        acquire_lock: bool = True,
    ) -> TriggerResult:
        """Execute a campaign, sending emails to all subscribed users."""
        campaign = await CampaignRepository.get_by_id(campaign_id)
        if campaign is None:
            raise CampaignNotFoundError(f"Campaign not found: {campaign_id}")

        if scheduled_time:
            scheduled_time = cls._normalize_datetime(scheduled_time)
            executed_times_utc = {
                cls._normalize_datetime(executed)
                for executed in campaign.executed_times
            }
            if scheduled_time in executed_times_utc:
                raise CampaignConflictError(
                    "Scheduled send already executed",
                )

        subject = campaign.subject
        if scheduled_time and campaign.use_custom_subjects:
            scheduled_time_utc = cls._normalize_datetime(scheduled_time)
            for send in campaign.scheduled_sends:
                if (
                    cls._normalize_datetime(send.time) == scheduled_time_utc
                    and send.subject
                ):
                    subject = send.subject
                    break

        if acquire_lock:
            switched_to_in_progress = (
                await CampaignRepository.mark_in_progress_if_allowed(campaign_id)
            )
            if not switched_to_in_progress:
                raise CampaignConflictError("Campaign is already in progress")
        started_at = datetime.now(timezone.utc)

        if not unsubscribe_url_base:
            unsubscribe_url_base = f"{settings.BASE_URL.rstrip('/')}/unsubscribe"

        sending_started = False
        try:
            emails = prefetched_emails
            if emails is None:
                emails = await UserServiceClient.get_subscribed_emails()
            total = len(emails)

            progress = ExecutionProgress(
                total_recipients=total,
                started_at=started_at,
            )
            await CampaignRepository.update_progress(campaign_id, progress)

            if not emails:
                logger.info("No subscribed users found", campaign_id=campaign_id)
                progress.is_complete = True
                await CampaignRepository.update_progress(campaign_id, progress)

                execution = ExecutionRecord(
                    scheduled_time=scheduled_time,
                    subject_used=subject,
                    started_at=started_at,
                    completed_at=datetime.now(timezone.utc),
                    sent_count=0,
                    failed_count=0,
                    recipient_emails=[],
                    failed_emails=[],
                    is_manual_trigger=scheduled_time is None,
                )
                await CampaignRepository.add_execution(
                    campaign_id, execution, scheduled_time
                )
                await cls._update_final_status(campaign_id)
                return TriggerResult(
                    campaign_id=campaign_id,
                    sent_count=0,
                    failed_count=0,
                    subject_used=subject,
                )

            update_interval = settings.PROGRESS_UPDATE_INTERVAL

            async def on_progress(sent: int, failed: int) -> None:
                if (sent + failed) % update_interval == 0 or (sent + failed) == total:
                    progress.sent_count = sent
                    progress.failed_count = failed
                    await CampaignRepository.update_progress(campaign_id, progress)

            sending_started = True
            results = await EmailService.send_bulk(
                recipients=emails,
                subject=subject,
                body_html=campaign.body_html,
                unsubscribe_url_base=unsubscribe_url_base,
                generate_token_func=UnsubscribeService.generate_token,
                progress_callback=on_progress,
            )

            sent_count = sum(1 for r in results if r.success)
            failed_count = sum(1 for r in results if not r.success)
            recipient_emails = [r.email for r in results if r.success]
            failed_emails = [r.email for r in results if not r.success]

            record_tasks = [
                UserServiceClient.record_mail_received(email, campaign_id)
                for email in recipient_emails
            ]
            if record_tasks:
                await asyncio.gather(*record_tasks, return_exceptions=True)

            execution = ExecutionRecord(
                scheduled_time=scheduled_time,
                subject_used=subject,
                started_at=started_at,
                completed_at=datetime.now(timezone.utc),
                sent_count=sent_count,
                failed_count=failed_count,
                recipient_emails=recipient_emails,
                failed_emails=failed_emails,
                is_manual_trigger=scheduled_time is None,
            )
            await CampaignRepository.add_execution(
                campaign_id, execution, scheduled_time
            )

            await cls._update_final_status(campaign_id)

            progress.sent_count = sent_count
            progress.failed_count = failed_count
            progress.is_complete = True
            await CampaignRepository.update_progress(campaign_id, progress)

            logger.info(
                "Campaign execution completed",
                campaign_id=campaign_id,
                sent=sent_count,
                failed=failed_count,
            )

            return TriggerResult(
                campaign_id=campaign_id,
                sent_count=sent_count,
                failed_count=failed_count,
                subject_used=subject,
            )

        except Exception as e:
            logger.error(
                "Campaign execution failed", campaign_id=campaign_id, error=str(e)
            )
            now = datetime.now(timezone.utc)
            retry_window = timedelta(
                minutes=settings.SCHEDULED_SEND_RETRY_WINDOW_MINUTES
            )
            if not sending_started and (
                scheduled_time is None or now - scheduled_time <= retry_window
            ):
                # Nobody got an email yet: keep the campaign scheduled so the
                # scheduler retries this send (or the later sends) next minute.
                status = (
                    CampaignStatus.SCHEDULED
                    if cls._has_pending_sends(campaign)
                    else CampaignStatus.FAILED
                )
                await CampaignRepository.update_status(campaign_id, status)
            else:
                # Emails went out, or the send is too late to retry: mark it
                # done with the error so nobody gets it twice and later sends run.
                execution = ExecutionRecord(
                    scheduled_time=scheduled_time,
                    subject_used=subject,
                    started_at=started_at,
                    completed_at=now,
                    is_manual_trigger=scheduled_time is None,
                    error=str(e),
                )
                await CampaignRepository.add_execution(
                    campaign_id, execution, scheduled_time
                )
                await cls._update_final_status(campaign_id)
            # Clear progress last: stale recovery needs it to find this run
            # if one of the writes above fails.
            await CampaignRepository.clear_progress(campaign_id)
            raise

    @classmethod
    async def trigger_now(
        cls, campaign_id: str, unsubscribe_url_base: str = ""
    ) -> TriggerStartResponse:
        """Trigger a campaign immediately in the background."""
        campaign = await CampaignRepository.get_by_id(campaign_id)
        if campaign is None:
            raise CampaignNotFoundError(f"Campaign not found: {campaign_id}")
        if campaign.status == CampaignStatus.IN_PROGRESS:
            raise CampaignConflictError("Campaign is already in progress")
        if campaign.status not in (CampaignStatus.SCHEDULED, CampaignStatus.FAILED):
            raise ValueError("Campaign can only be triggered when scheduled or failed")

        previous_status = campaign.status

        switched_to_in_progress = await CampaignRepository.mark_in_progress_if_allowed(
            campaign_id
        )
        if not switched_to_in_progress:
            raise CampaignConflictError("Campaign is already in progress")

        try:
            emails = await UserServiceClient.get_subscribed_emails()
        except Exception:
            await CampaignRepository.update_status(campaign_id, previous_status)
            await CampaignRepository.clear_progress(campaign_id)
            raise

        total = len(emails)
        progress = ExecutionProgress(
            total_recipients=total,
            started_at=datetime.now(timezone.utc),
        )
        await CampaignRepository.update_progress(campaign_id, progress)

        if not unsubscribe_url_base:
            unsubscribe_url_base = f"{settings.BASE_URL.rstrip('/')}/unsubscribe"

        try:
            task = asyncio.create_task(
                cls._execute_in_background(campaign_id, unsubscribe_url_base, emails)
            )
            cls._background_tasks.add(task)
            task.add_done_callback(cls._background_tasks.discard)
        except Exception:
            await CampaignRepository.update_status(campaign_id, previous_status)
            await CampaignRepository.clear_progress(campaign_id)
            raise

        return TriggerStartResponse(
            campaign_id=campaign_id,
            total_recipients=total,
            status="in_progress",
        )

    @classmethod
    async def get_recipient_preview(cls) -> RecipientPreviewResponse:
        """Get recipient count and estimated delivery duration."""
        emails = await UserServiceClient.get_subscribed_emails()
        total_recipients = len(emails)
        estimated_seconds = cls._estimate_delivery_seconds(total_recipients)
        estimated_minutes = (
            int((estimated_seconds / 60) + 0.999) if estimated_seconds else 0
        )

        return RecipientPreviewResponse(
            total_recipients=total_recipients,
            estimated_seconds=estimated_seconds,
            estimated_minutes=estimated_minutes,
            rate_per_second=round(cls._estimate_rate_per_second(), 2),
        )

    @classmethod
    async def _execute_in_background(
        cls,
        campaign_id: str,
        unsubscribe_url_base: str,
        prefetched_emails: list[str],
    ) -> None:
        """Wrapper for background execution with error logging."""
        try:
            await cls.execute_campaign(
                campaign_id=campaign_id,
                scheduled_time=None,
                unsubscribe_url_base=unsubscribe_url_base,
                prefetched_emails=prefetched_emails,
                acquire_lock=False,
            )
        except Exception as e:
            logger.error(
                "Background campaign execution failed",
                campaign_id=campaign_id,
                error=str(e),
            )
            try:
                campaign = await CampaignRepository.get_by_id(campaign_id)
                # Only release a run still stuck in in_progress; otherwise
                # execute_campaign already set the right status.
                if campaign and campaign.status == CampaignStatus.IN_PROGRESS:
                    status = (
                        CampaignStatus.SCHEDULED
                        if cls._has_pending_sends(campaign)
                        else CampaignStatus.FAILED
                    )
                    await CampaignRepository.update_status(campaign_id, status)
                    await CampaignRepository.clear_progress(campaign_id)
            except Exception as cleanup_error:
                logger.error(
                    "Failed to cleanup campaign after background failure",
                    campaign_id=campaign_id,
                    error=str(cleanup_error),
                )

    @classmethod
    def _has_pending_sends(cls, campaign: CampaignInDB) -> bool:
        """True if any scheduled send has not been executed yet."""
        executed_times_utc = {
            cls._normalize_datetime(executed) for executed in campaign.executed_times
        }
        return any(
            cls._normalize_datetime(send.time) not in executed_times_utc
            for send in campaign.scheduled_sends
        )

    @classmethod
    def _decide_status(cls, campaign: CampaignInDB) -> CampaignStatus:
        """Decide a campaign's status from its pending sends and run history.

        Pending sends are checked first: one failed run must never stop the
        campaign's later scheduled sends, because the scheduler only picks up
        campaigns that are ``scheduled``.
        """
        if cls._has_pending_sends(campaign):
            return CampaignStatus.SCHEDULED

        def run_failed(execution: ExecutionRecord) -> bool:
            return execution.error is not None or (
                execution.sent_count == 0 and execution.failed_count > 0
            )

        if campaign.executions and all(run_failed(e) for e in campaign.executions):
            return CampaignStatus.FAILED
        if any(e.failed_count > 0 or e.error is not None for e in campaign.executions):
            return CampaignStatus.PARTIALLY_COMPLETED
        return CampaignStatus.COMPLETED

    @classmethod
    async def _update_final_status(cls, campaign_id: str) -> None:
        """Update campaign status based on executions and scheduled sends."""
        campaign = await CampaignRepository.get_by_id(campaign_id)
        if campaign is None:
            return

        status = cls._decide_status(campaign)
        await CampaignRepository.update_status(campaign_id, status)
