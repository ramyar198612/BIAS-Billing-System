
from django.conf import settings
from django.core.mail import send_mail

from .models import EmailLog


def send_notification_email(event, recipient, subject, message):
    if not recipient:
        return False

    log = EmailLog.objects.create(
        event=event,
        recipient=recipient,
        subject=subject,
        body=message,
        status=EmailLog.Status.FAILED,
    )

    try:
        sent_count = send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL or None,
            recipient_list=[recipient],
            fail_silently=False,
        )

        if sent_count:
            log.status = EmailLog.Status.SENT
            log.error = ""
            log.save(update_fields=["status", "error"])
            return True

        log.error = "Email backend did not confirm delivery."
        log.save(update_fields=["error"])
        return False

    except Exception as exc:
        log.error = str(exc)
        log.save(update_fields=["error"])
        return False
