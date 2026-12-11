
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import CompanySettings
from .serializers import CompanySettingsSerializer


class CompanySettingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get_object(self):
        settings, _ = CompanySettings.objects.get_or_create(pk=1)
        return settings

    def get(self, request):
        serializer = CompanySettingsSerializer(self.get_object())
        return Response(serializer.data)

    def put(self, request):
        serializer = CompanySettingsSerializer(
            self.get_object(),
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    def patch(self, request):
        return self.put(request)
