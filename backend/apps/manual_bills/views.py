
from rest_framework import filters, viewsets
from rest_framework.permissions import IsAuthenticated

from .models import ManualBill
from .serializers import ManualBillSerializer


class ManualBillViewSet(viewsets.ModelViewSet):
    queryset = ManualBill.objects.select_related("customer")
    serializer_class = ManualBillSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [filters.SearchFilter]
    search_fields = [
        "bill_number",
        "customer_name",
        "customer_mobile",
        "description",
        "status",
    ]
