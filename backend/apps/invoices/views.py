
from io import BytesIO
from decimal import Decimal
from urllib.request import urlopen
from xml.sax.saxutils import escape

from django.http import HttpResponse

from rest_framework import filters, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER, TA_RIGHT, TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    Image,
)

from apps.company.models import CompanySettings
from .models import Invoice
from .serializers import InvoiceSerializer


# --------------------------------------------------
# COMMON HELPERS
# --------------------------------------------------

NAVY = colors.HexColor("#183153")
BLUE = colors.HexColor("#285A8E")
PALE_BLUE = colors.HexColor("#EAF2FA")
LIGHT_BLUE = colors.HexColor("#DCE8F5")
LIGHT_GREY = colors.HexColor("#F4F6F8")
BORDER = colors.HexColor("#D5DDE5")
DARK = colors.HexColor("#263445")
GREY = colors.HexColor("#65758B")
GREEN_BG = colors.HexColor("#E5F4EA")
GREEN = colors.HexColor("#207245")
WHITE = colors.white


def safe_text(value):
    return escape(str(value or "-"))


def money(value):
    return f"Rs. {Decimal(str(value or 0)):,.2f}"


def get_company_logo(logo_url):
    if not logo_url:
        return None

    try:
        import certifi
        import ssl

        ssl_context = ssl.create_default_context(
            cafile=certifi.where()
        )

        with urlopen(
            logo_url,
            timeout=10,
            context=ssl_context
        ) as response:
            image_data = BytesIO(response.read())

        logo = Image(
            image_data,
            width=22 * mm,
            height=22 * mm,
            kind="proportional",
        )
        logo.hAlign = "LEFT"
        return logo

    except Exception as e:
        print("LOGO ERROR:", str(e))
        return None


class InvoiceViewSet(viewsets.ModelViewSet):

    queryset = (
        Invoice.objects
        .select_related("customer")
        .prefetch_related("items")
    )

    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [filters.SearchFilter]
    search_fields = [
        "invoice_number",
        "customer__name",
        "status",
    ]

    @action(detail=True, methods=["get"], url_path="pdf")
    def pdf(self, request, pk=None):

        invoice = self.get_object()
        customer = invoice.customer

        company = CompanySettings.objects.filter(pk=1).first()

        buffer = BytesIO()

        document = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=12 * mm,
            leftMargin=12 * mm,
            topMargin=12 * mm,
            bottomMargin=12 * mm,
        )

        styles = getSampleStyleSheet()

        # ------------------------------------------
        # PDF TEXT STYLES
        # ------------------------------------------

        company_title_style = ParagraphStyle(
            "CompanyTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=13,
            leading=16,
            alignment=TA_CENTER,
            textColor=WHITE,
        )

        company_address_style = ParagraphStyle(
            "CompanyAddress",
            parent=styles["Normal"],
            fontSize=7,
            leading=9,
            alignment=TA_CENTER,
            textColor=WHITE,
        )

        invoice_header_style = ParagraphStyle(
            "InvoiceHeader",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=15,
            alignment=TA_RIGHT,
            textColor=WHITE,
        )

        heading_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9,
            leading=12,
            textColor=NAVY,
            spaceAfter=5,
        )

        normal_style = ParagraphStyle(
            "SmallText",
            parent=styles["Normal"],
            fontSize=7.5,
            leading=11,
            textColor=DARK,
        )

        small_grey_style = ParagraphStyle(
            "SmallGrey",
            parent=normal_style,
            textColor=GREY,
            fontSize=7,
        )

        table_header_style = ParagraphStyle(
            "TableHeader",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8,
            leading=10,
            textColor=WHITE,
        )

        elements = []

        # ------------------------------------------
        # COMPANY INFORMATION
        # ------------------------------------------

        company_name = company.business_name if company else "Company"
        company_address = company.address if company else ""
        company_email = company.email if company else ""
        company_mobile = company.mobile if company else ""
        company_website = company.website if company else ""

        logo = get_company_logo(company.logo) if company else None

        logo_cell = (
            logo
            if logo
            else Paragraph(
                "<b>LOGO</b>",
                ParagraphStyle(
                    "LogoFallback",
                    parent=normal_style,
                    textColor=WHITE,
                    alignment=TA_CENTER,
                ),
            )
        )

        company_header = Paragraph(
            f"<b>{safe_text(company_name)}</b><br/>"
            f"<font size='7'>{safe_text(company_address)}</font>",
            company_title_style,
        )

        invoice_header = Paragraph(
            "<b>GST INVOICE</b><br/>"
            f"<font size='8'>Invoice No: "
            f"{safe_text(invoice.invoice_number)}</font><br/>"
            f"<font size='8'>Invoice Date: "
            f"{safe_text(invoice.invoice_date)}</font>",
            invoice_header_style,
        )

        header_table = Table(
            [[logo_cell, company_header, invoice_header]],
            colWidths=[60, 265, 185],
        )

        header_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), NAVY),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (0, 0), (0, 0), "LEFT"),
            ("ALIGN", (1, 0), (1, 0), "CENTER"),
            ("ALIGN", (2, 0), (2, 0), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 12),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
        ]))

        elements.append(header_table)
        elements.append(Spacer(1, 12))

        # ------------------------------------------
        # CUSTOMER AND COMPANY CONTACT DETAILS
        # ------------------------------------------

        customer_email = invoice.email or customer.email
        customer_mobile = invoice.mobile or customer.mobile
        customer_address = invoice.address or customer.address

        customer_details = [
            Paragraph("CUSTOMER DETAILS", heading_style),
            Paragraph(
                f"<b>Name:</b> {safe_text(customer.name)}<br/>"
                f"<b>Company:</b> {safe_text(customer.company)}<br/>"
                f"<b>Email:</b> {safe_text(customer_email)}<br/>"
                f"<b>Phone:</b> {safe_text(customer_mobile)}<br/>"
                f"<b>Address:</b> {safe_text(customer_address)}<br/>"
                f"<b>State:</b> {safe_text(customer.state)}<br/>"
                f"<b>GSTIN:</b> {safe_text(customer.gstin)}",
                normal_style,
            ),
        ]

        company_contact = [
            Paragraph("COMPANY CONTACT", heading_style),
            Paragraph(
                f"<b>Company:</b> {safe_text(company_name)}<br/>"
                f"<b>Phone:</b> {safe_text(company_mobile)}<br/>"
                f"<b>Email:</b> {safe_text(company_email)}<br/>"
                f"<b>Website:</b> {safe_text(company_website)}",
                normal_style,
            ),
        ]

        details_table = Table(
            [[customer_details, company_contact]],
            colWidths=[260, 250],
        )

        details_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, 0), PALE_BLUE),
            ("BACKGROUND", (1, 0), (1, 0), LIGHT_GREY),
            ("BOX", (0, 0), (-1, -1), 0.7, BORDER),
            ("INNERGRID", (0, 0), (-1, -1), 0.7, BORDER),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ]))

        elements.append(details_table)
        elements.append(Spacer(1, 10))

        # ------------------------------------------
        # BANK DETAILS
        # ------------------------------------------

        bank_details = [
            Paragraph("PAYMENT METHOD / BANK DETAILS", heading_style),
            Paragraph(
                f"<b>Bank:</b> {safe_text(company.bank_name if company else '')}<br/>"
                f"<b>Account Name:</b> {safe_text(company.account_name if company else '')}<br/>"
                f"<b>Account Number:</b> {safe_text(company.account_number if company else '')}<br/>"
                f"<b>Branch:</b> {safe_text(company.branch if company else '')}<br/>"
                f"<b>IFSC:</b> {safe_text(company.ifsc_code if company else '')}<br/>"
                f"<b>UPI:</b> {safe_text(company.upi_id if company else '')}",
                normal_style,
            ),
        ]

        payment_table = Table(
            [[bank_details]],
            colWidths=[510],
        )

        payment_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), PALE_BLUE),
            ("BOX", (0, 0), (-1, -1), 0.7, BORDER),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))

        elements.append(payment_table)
        elements.append(Spacer(1, 12))

        # ------------------------------------------
        # INVOICE ITEMS
        # ------------------------------------------

        elements.append(
            Paragraph("INVOICE DETAILS", heading_style)
        )

        rows = [[
            Paragraph("Description", table_header_style),
            Paragraph("Qty", table_header_style),
            Paragraph("Price", table_header_style),
            Paragraph("Total", table_header_style),
        ]]

        for item in invoice.items.all():
            rows.append([
                Paragraph(safe_text(item.description), normal_style),
                str(item.quantity),
                money(item.rate),
                money(item.line_total),
            ])

        items_table = Table(
            rows,
            colWidths=[235, 55, 100, 120],
            repeatRows=1,
        )

        items_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, LIGHT_GREY]),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ]))

        elements.append(items_table)
        elements.append(Spacer(1, 12))

        # ------------------------------------------
        # GST CALCULATION - EXISTING LOGIC PRESERVED
        # ------------------------------------------

        gst_amount = Decimal(str(invoice.gst or 0))
        gst_percent = Decimal(str(invoice.gst_percent or 0))

        company_state = (
            "".join(company.state.casefold().split())
            if company and company.state
            else ""
        )

        customer_state = (
            "".join(customer.state.casefold().split())
            if customer.state
            else ""
        )

        gst_rows = []

        if company_state and customer_state:

            if company_state == customer_state:

                half_gst = (
                    gst_amount / Decimal("2")
                ).quantize(Decimal("0.01"))

                other_half = gst_amount - half_gst

                gst_rows.append([
                    "CGST",
                    f"{gst_percent / Decimal('2')}%",
                    money(half_gst),
                ])

                gst_rows.append([
                    "SGST",
                    f"{gst_percent / Decimal('2')}%",
                    money(other_half),
                ])

            else:

                gst_rows.append([
                    "IGST",
                    f"{gst_percent}%",
                    money(gst_amount),
                ])

        elif gst_amount:

            gst_rows.append([
                "GST",
                f"{gst_percent}%",
                money(gst_amount),
            ])

        # ------------------------------------------
        # GRAND TOTAL AND PAYMENT SUMMARY
        # ------------------------------------------

        pending_amount = max(
            Decimal(str(invoice.total_amount or 0))
            - Decimal(str(invoice.paid_amount or 0)),
            Decimal("0"),
        )

        summary_rows = [
            ["Subtotal", money(invoice.amount)],
        ]

        summary_rows.extend(gst_rows)

        summary_rows.extend([
            ["Grand Total", money(invoice.total_amount)],
            ["Paid Amount", money(invoice.paid_amount)],
            ["Pending Amount", money(pending_amount)],
        ])

        summary_table = Table(
            summary_rows,
            colWidths=[175, 120],
            hAlign="RIGHT",
        )

        grand_total_row = len(summary_rows) - 3
        paid_row = len(summary_rows) - 2
        pending_row = len(summary_rows) - 1

        summary_table.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, BORDER),
            ("BACKGROUND", (0, 0), (-1, -1), WHITE),
            ("ALIGN", (1, 0), (1, -1), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("FONTSIZE", (0, 0), (-1, -1), 8),

            ("BACKGROUND", (0, grand_total_row), (-1, grand_total_row), LIGHT_BLUE),
            ("TEXTCOLOR", (0, grand_total_row), (-1, grand_total_row), NAVY),
            ("FONTNAME", (0, grand_total_row), (-1, grand_total_row), "Helvetica-Bold"),
            ("FONTSIZE", (0, grand_total_row), (-1, grand_total_row), 9),

            ("TEXTCOLOR", (0, paid_row), (-1, paid_row), GREEN),
            ("FONTNAME", (0, paid_row), (-1, paid_row), "Helvetica-Bold"),

            ("BACKGROUND", (0, pending_row), (-1, pending_row), LIGHT_GREY),
            ("FONTNAME", (0, pending_row), (-1, pending_row), "Helvetica-Bold"),
        ]))

        elements.append(summary_table)
        elements.append(Spacer(1, 10))

        # ------------------------------------------
        # PAYMENT STATUS
        # ------------------------------------------

        status_table = Table(
            [[
                Paragraph(
                    f"<b>PAYMENT STATUS:</b> {safe_text(invoice.status)}",
                    ParagraphStyle(
                        "PaymentStatus",
                        parent=normal_style,
                        fontName="Helvetica-Bold",
                        textColor=GREEN,
                        fontSize=8,
                    ),
                )
            ]],
            colWidths=[510],
        )

        status_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), GREEN_BG),
            ("BOX", (0, 0), (-1, -1), 0.6, colors.HexColor("#B8DEC5")),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ]))

        elements.append(status_table)
        elements.append(Spacer(1, 10))

        # ------------------------------------------
        # FOOTER
        # ------------------------------------------

        footer = Paragraph(
            "Thank you for your business.",
            ParagraphStyle(
                "InvoiceFooter",
                parent=normal_style,
                alignment=TA_CENTER,
                textColor=GREY,
                fontSize=8,
            ),
        )

        elements.append(footer)

        # ------------------------------------------
        # GENERATE PDF
        # ------------------------------------------

        document.build(elements)

        response = HttpResponse(
            buffer.getvalue(),
            content_type="application/pdf",
        )

        response["Content-Disposition"] = (
            f'attachment; filename="{invoice.invoice_number}.pdf"'
        )

        return response
