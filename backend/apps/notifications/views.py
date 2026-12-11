
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework import status

from .models import EmailLog
from .serializers import SendEmailSerializer
from .services import send_notification_email


class SendEmailView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = SendEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        data = serializer.validated_data

        success = send_notification_email(
            event=EmailLog.Event.CUSTOM,
            recipient=data["recipient"],
            subject=data["subject"],
            message=data["message"],
        )

        if success:
            return Response(
                {"detail": "Email sent successfully."},
                status=status.HTTP_200_OK,
            )

        return Response(
            {"detail": "Email sending failed. Check email logs."},
            status=status.HTTP_400_BAD_REQUEST,
        )


class EmailLogListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        logs = EmailLog.objects.all()[:200]

        data = [
            {
                "id": log.id,
                "event": log.event,
                "recipient": log.recipient,
                "subject": log.subject,
                "status": log.status,
                "error": log.error,
                "createdAt": log.created_at,
            }
            for log in logs
        ]

        return Response(data)
