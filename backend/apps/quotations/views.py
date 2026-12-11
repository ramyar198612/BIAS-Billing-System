
from io import BytesIO
from xml.sax.saxutils import escape

from django.http import HttpResponse

from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)

from .models import Quotation
from .serializers import QuotationSerializer


class QuotationViewSet(viewsets.ModelViewSet):
    queryset = Quotation.objects.select_related(
        "customer"
    ).prefetch_related("items")

    serializer_class = QuotationSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [filters.SearchFilter]
    search_fields = [
        "quotation_number",
        "customer__name",
        "status",
    ]

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):
        quotation = self.get_object()

        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=35,
            leftMargin=35,
            topMargin=35,
            bottomMargin=35,
        )

        styles = getSampleStyleSheet()

        safe = lambda value: escape(str(value or ""))

        elements = [
            Paragraph("BIAS - QUOTATION", styles["Title"]),
            Spacer(1, 15),
            Paragraph(
                f"Quotation Number: {safe(quotation.quotation_number)}",
                styles["Normal"],
            ),
            Paragraph(
                f"Date: {safe(quotation.quotation_date)}",
                styles["Normal"],
            ),
            Paragraph(
                f"Valid Until: {safe(quotation.validity_date)}",
                styles["Normal"],
            ),
            Paragraph(
                f"Customer: {safe(quotation.customer.name)}",
                styles["Normal"],
            ),
            Spacer(1, 15),
        ]

        rows = [["Description", "Quantity", "Rate", "Total"]]

        for item in quotation.items.all():
            line_total = item.quantity * item.rate

            rows.append([
                Paragraph(safe(item.description), styles["Normal"]),
                str(item.quantity),
                str(item.rate),
                str(line_total),
            ])

        rows.extend([
            ["", "", "Subtotal", str(quotation.amount)],
            ["", "", f"GST ({quotation.gst_percent}%)", str(quotation.gst)],
            ["", "", "Grand Total", str(quotation.total_amount)],
            ["", "", "Status", safe(quotation.status)],
        ])

        table = Table(
            rows,
            colWidths=[240, 75, 75, 100],
            repeatRows=1,
        )

        table.setStyle(TableStyle([
            (
                "BACKGROUND",
                (0, 0),
                (-1, 0),
                colors.HexColor("#243B53"),
            ),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("PADDING", (0, 0), (-1, -1), 7),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))

        elements.append(table)

        document.build(elements)

        response = HttpResponse(
            buffer.getvalue(),
            content_type="application/pdf",
        )

        response["Content-Disposition"] = (
            f'attachment; filename="{quotation.quotation_number}.pdf"'
        )

        return response
