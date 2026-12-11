
from io import BytesIO
from decimal import Decimal
from urllib.request import urlopen

from django.http import HttpResponse
from django.db.models import Sum

from rest_framework import filters, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action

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
from .models import Bill
from .serializers import BillSerializer


# ==========================================
# COMMON HELPERS
# ==========================================

NAVY = colors.HexColor("#183153")
BLUE = colors.HexColor("#245B8F")
LIGHT_BLUE = colors.HexColor("#EAF2F8")
PALE_BLUE = colors.HexColor("#F4F8FC")
LIGHT_GREY = colors.HexColor("#E5EAF0")
DARK = colors.HexColor("#263445")
GREY = colors.HexColor("#64748B")
WHITE = colors.white
GREEN_BG = colors.HexColor("#E8F5EE")
GREEN = colors.HexColor("#18794E")


def safe_text(value):
    from xml.sax.saxutils import escape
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

        logo.hAlign = "CENTER"
        return logo

    except Exception as e:
        print("LOGO ERROR:", str(e))
        return None


# ==========================================
# BILL VIEWSET
# ==========================================

class BillViewSet(viewsets.ModelViewSet):

    queryset = (
        Bill.objects
        .select_related("customer", "invoice")
        .prefetch_related("items")
    )

    serializer_class = BillSerializer
    permission_classes = [IsAuthenticated]

    filter_backends = [filters.SearchFilter]
    search_fields = [
        "bill_number",
        "customer__name",
        "status",
    ]

    @action(
        detail=True,
        methods=["get"],
        url_path="pdf"
    )
    def pdf(self, request, pk=None):

        bill = self.get_object()
        invoice = bill.invoice
        customer = bill.customer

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

        # ==================================
        # PDF TEXT STYLES
        # ==================================

        company_title_style = ParagraphStyle(
            "CompanyTitle",
            parent=styles["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=15,
            leading=19,
            textColor=WHITE,
            alignment=TA_CENTER,
            spaceAfter=4,
        )

        company_address_style = ParagraphStyle(
            "CompanyAddress",
            parent=styles["Normal"],
            fontSize=7.5,
            leading=10,
            textColor=WHITE,
            alignment=TA_CENTER,
        )

        receipt_title_style = ParagraphStyle(
            "ReceiptTitle",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=13,
            textColor=WHITE,
            alignment=TA_RIGHT,
        )

        section_style = ParagraphStyle(
            "SectionHeading",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=8.5,
            leading=11,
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

        right_style = ParagraphStyle(
            "RightText",
            parent=normal_style,
            alignment=TA_RIGHT,
        )

        white_small_style = ParagraphStyle(
            "WhiteSmall",
            parent=normal_style,
            textColor=WHITE,
            alignment=TA_RIGHT,
            fontSize=7,
            leading=10,
        )

        table_header_style = ParagraphStyle(
            "TableHeader",
            parent=normal_style,
            fontName="Helvetica-Bold",
            fontSize=7.5,
            leading=9,
            textColor=WHITE,
        )

        table_header_right_style = ParagraphStyle(
            "TableHeaderRight",
            parent=table_header_style,
            alignment=TA_RIGHT,
        )

        elements = []

        company_name = company.business_name if company else "Company"
        company_address = company.address if company else ""

        # ==================================
        # COMPANY HEADER
        # ==================================

        logo = get_company_logo(company.logo) if company else None

        logo_cell = (
            logo
            if logo
            else Paragraph(
                "<b>BIAS</b>",
                ParagraphStyle(
                    "LogoFallback",
                    parent=normal_style,
                    fontName="Helvetica-Bold",
                    fontSize=12,
                    textColor=WHITE,
                    alignment=TA_CENTER,
                ),
            )
        )

        company_header = [
            Paragraph(
                safe_text(company_name),
                company_title_style,
            ),
            Paragraph(
                safe_text(company_address),
                company_address_style,
            ),
            Paragraph(
                f"{safe_text(company.email if company else '')}"
                f" &nbsp; | &nbsp; "
                f"{safe_text(company.mobile if company else '')}",
                company_address_style,
            ),
        ]

        invoice_number = invoice.invoice_number if invoice else "-"
        invoice_date = invoice.invoice_date if invoice else "-"

        bill_header = [
            Paragraph("PAYMENT RECEIPT", receipt_title_style),
            Paragraph(
                f"Invoice No: {safe_text(invoice_number)}",
                white_small_style,
            ),
            Paragraph(
                f"Invoice Date: {safe_text(invoice_date)}",
                white_small_style,
            ),
            Paragraph(
                f"Bill ID: {bill.id}",
                white_small_style,
            ),
            Paragraph(
                f"Bill No: {safe_text(bill.bill_number)}",
                white_small_style,
            ),
            Paragraph(
                f"Bill Date: {safe_text(bill.bill_date)}",
                white_small_style,
            ),
        ]

        header_table = Table(
            [[logo_cell, company_header, bill_header]],
            colWidths=[60, 260, 180],
        )

        header_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), NAVY),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (0, 0), (0, 0), "CENTER"),
            ("ALIGN", (2, 0), (2, 0), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 12),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 12),
        ]))

        elements.append(header_table)
        elements.append(Spacer(1, 12))

        # ==================================
        # PAYMENT CALCULATIONS
        # ==================================

        if invoice:

            total_amount = Decimal(str(invoice.total_amount or 0))

            current_payment = Decimal(str(bill.paid_amount or 0))

            all_payment_bills = Bill.objects.filter(
                invoice=invoice
            )

            total_recorded_payments = (
                all_payment_bills.aggregate(
                    total=Sum("paid_amount")
                )["total"] or Decimal("0")
            )

            opening_paid = (
                Decimal(str(invoice.paid_amount or 0))
                - Decimal(str(total_recorded_payments))
            )

            opening_paid = max(opening_paid, Decimal("0"))

            previous_bills_paid = (
                all_payment_bills
                .filter(id__lt=bill.id)
                .aggregate(total=Sum("paid_amount"))["total"]
                or Decimal("0")
            )

            paid_before = opening_paid + Decimal(
                str(previous_bills_paid)
            )

            pending_before = max(
                total_amount - paid_before,
                Decimal("0"),
            )

            pending_after = max(
                pending_before - current_payment,
                Decimal("0"),
            )

            invoice_amount = Decimal(str(invoice.amount or 0))
            gst_amount = Decimal(str(invoice.gst or 0))
            gst_percent = Decimal(str(invoice.gst_percent or 0))

        else:

            total_amount = Decimal(str(bill.total_amount or 0))
            current_payment = Decimal(str(bill.paid_amount or 0))

            paid_before = Decimal("0")
            pending_before = total_amount

            pending_after = max(
                total_amount - current_payment,
                Decimal("0"),
            )

            invoice_amount = Decimal(str(bill.amount or 0))
            gst_amount = Decimal(str(bill.gst or 0))
            gst_percent = Decimal(str(bill.gst_percent or 0))

        # ==================================
        # CUSTOMER DETAILS & PAYMENT SUMMARY
        # ==================================

        customer_details = [
            Paragraph("CUSTOMER DETAILS", section_style),
            Paragraph(
                f"<b>Customer:</b> {safe_text(customer.name)}<br/>"
                f"<b>Company:</b> {safe_text(customer.company)}<br/>"
                f"<b>Email:</b> {safe_text(customer.email)}<br/>"
                f"<b>Phone:</b> {safe_text(customer.mobile)}<br/>"
                f"<b>Address:</b> {safe_text(customer.address)}<br/>"
                f"<b>State:</b> {safe_text(customer.state)}<br/>"
                f"<b>GSTIN:</b> {safe_text(customer.gstin)}",
                normal_style,
            ),
        ]

        receipt_details = [
            Paragraph("PAYMENT SUMMARY", section_style),
            Paragraph(
                f"Invoice Total: <b>{money(total_amount)}</b><br/>"
                f"Paid Before This Bill: {money(paid_before)}<br/>"
                f"Pending Before This Bill: {money(pending_before)}",
                normal_style,
            ),
            Spacer(1, 4),
            Paragraph(
                f"<b>This Bill Paid: {money(current_payment)}</b>",
                ParagraphStyle(
                    "CurrentPayment",
                    parent=normal_style,
                    textColor=GREEN,
                    fontSize=8,
                    leading=12,
                ),
            ),
            Paragraph(
                f"<b>Pending After This Bill: {money(pending_after)}</b>",
                ParagraphStyle(
                    "PendingPayment",
                    parent=normal_style,
                    textColor=NAVY,
                    fontSize=8,
                    leading=12,
                ),
            ),
        ]

        details_table = Table(
            [[customer_details, receipt_details]],
            colWidths=[250, 250],
        )

        details_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (0, 0), PALE_BLUE),
            ("BACKGROUND", (1, 0), (1, 0), LIGHT_BLUE),
            ("BOX", (0, 0), (-1, -1), 0.7, LIGHT_GREY),
            ("INNERGRID", (0, 0), (-1, -1), 0.5, LIGHT_GREY),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 9),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 9),
        ]))

        elements.append(details_table)
        elements.append(Spacer(1, 10))

        # ==================================
        # BANK DETAILS
        # ==================================

        bank_details = [
            Paragraph("PAYMENT &amp; BANK DETAILS", section_style),
            Paragraph(
                f"<b>Bill Reference:</b> {safe_text(bill.bill_number)}"
                f"&nbsp;&nbsp;&nbsp; "
                f"<b>Bank:</b> {safe_text(company.bank_name if company else '')}<br/>"
                f"<b>Account Name:</b> {safe_text(company.account_name if company else '')}"
                f"&nbsp;&nbsp;&nbsp; "
                f"<b>Account Number:</b> {safe_text(company.account_number if company else '')}<br/>"
                f"<b>IFSC:</b> {safe_text(company.ifsc_code if company else '')}"
                f"&nbsp;&nbsp;&nbsp; "
                f"<b>Branch:</b> {safe_text(company.branch if company else '')}",
                normal_style,
            ),
        ]

        bank_table = Table(
            [[bank_details]],
            colWidths=[500],
        )

        bank_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), PALE_BLUE),
            ("BOX", (0, 0), (-1, -1), 0.7, LIGHT_GREY),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 8),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ]))

        elements.append(bank_table)
        elements.append(Spacer(1, 10))

        # ==================================
        # GST SUMMARY
        # ==================================

        elements.append(
            Paragraph("GST SUMMARY", section_style)
        )

        gst_rows = [
            [
                Paragraph("Description", table_header_style),
                Paragraph("Rate", table_header_right_style),
                Paragraph("Tax Amount", table_header_right_style),
            ],
            [
                Paragraph("Subtotal", normal_style),
                Paragraph("-", right_style),
                Paragraph(money(invoice_amount), right_style),
            ],
        ]

        if invoice:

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

            if company_state and customer_state:

                if company_state == customer_state:

                    half_gst = (
                        gst_amount / Decimal("2")
                    ).quantize(Decimal("0.01"))

                    other_half = gst_amount - half_gst

                    gst_rows.append([
                        Paragraph("CGST", normal_style),
                        Paragraph(
                            f"{gst_percent / Decimal('2')}%",
                            right_style,
                        ),
                        Paragraph(money(half_gst), right_style),
                    ])

                    gst_rows.append([
                        Paragraph("SGST", normal_style),
                        Paragraph(
                            f"{gst_percent / Decimal('2')}%",
                            right_style,
                        ),
                        Paragraph(money(other_half), right_style),
                    ])

                else:

                    gst_rows.append([
                        Paragraph("IGST", normal_style),
                        Paragraph(f"{gst_percent}%", right_style),
                        Paragraph(money(gst_amount), right_style),
                    ])

            elif gst_amount:

                gst_rows.append([
                    Paragraph("GST", normal_style),
                    Paragraph(f"{gst_percent}%", right_style),
                    Paragraph(money(gst_amount), right_style),
                ])

        elif gst_amount:

            gst_rows.append([
                Paragraph("GST", normal_style),
                Paragraph(f"{gst_percent}%", right_style),
                Paragraph(money(gst_amount), right_style),
            ])

        gst_rows.append([
            Paragraph("<b>INVOICE GRAND TOTAL</b>", normal_style),
            Paragraph("", normal_style),
            Paragraph(
                f"<b>{money(total_amount)}</b>",
                right_style,
            ),
        ])

        gst_table = Table(
            gst_rows,
            colWidths=[250, 70, 180],
            repeatRows=1,
        )

        gst_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("BACKGROUND", (0, -1), (-1, -1), LIGHT_BLUE),
            ("TEXTCOLOR", (0, -1), (-1, -1), NAVY),
            ("BOX", (0, 0), (-1, -1), 0.7, LIGHT_GREY),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, LIGHT_GREY),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 8),
            ("RIGHTPADDING", (0, 0), (-1, -1), 8),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
            ("LINEABOVE", (0, -1), (-1, -1), 1, NAVY),
        ]))

        elements.append(gst_table)
        elements.append(Spacer(1, 10))

        # ==================================
        # ORIGINAL INVOICE DETAILS
        # ==================================

        elements.append(
            Paragraph("INVOICE DETAILS", section_style)
        )

        item_rows = [[
            Paragraph("Description", table_header_style),
            Paragraph("Qty", table_header_right_style),
            Paragraph("Price", table_header_right_style),
            Paragraph("Total", table_header_right_style),
        ]]

        if invoice:
            invoice_items = invoice.items.all()
        else:
            invoice_items = bill.items.all()

        for item in invoice_items:
            item_rows.append([
                Paragraph(safe_text(item.description), normal_style),
                Paragraph(safe_text(item.quantity), right_style),
                Paragraph(money(item.rate), right_style),
                Paragraph(money(item.line_total), right_style),
            ])

        item_table = Table(
            item_rows,
            colWidths=[220, 45, 105, 130],
            repeatRows=1,
        )

        item_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), NAVY),
            ("BOX", (0, 0), (-1, -1), 0.7, LIGHT_GREY),
            ("INNERGRID", (0, 0), (-1, -1), 0.4, LIGHT_GREY),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("ALIGN", (1, 1), (-1, -1), "RIGHT"),
            ("LEFTPADDING", (0, 0), (-1, -1), 7),
            ("RIGHTPADDING", (0, 0), (-1, -1), 7),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [WHITE, PALE_BLUE]),
        ]))

        elements.append(item_table)
        elements.append(Spacer(1, 12))

        # ==================================
        # PAYMENT STATUS
        # ==================================

        status_text = Paragraph(
            f"<b>PAYMENT STATUS:</b> {safe_text(bill.status)}",
            ParagraphStyle(
                "PaymentStatus",
                parent=normal_style,
                fontName="Helvetica-Bold",
                fontSize=8,
                textColor=GREEN if bill.status == "Paid" else NAVY,
            ),
        )

        status_table = Table(
            [[status_text]],
            colWidths=[500],
        )

        status_table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, -1), GREEN_BG),
            ("BOX", (0, 0), (-1, -1), 0.6, LIGHT_GREY),
            ("LEFTPADDING", (0, 0), (-1, -1), 9),
            ("RIGHTPADDING", (0, 0), (-1, -1), 9),
            ("TOPPADDING", (0, 0), (-1, -1), 7),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 7),
        ]))

        elements.append(status_table)
        elements.append(Spacer(1, 14))

        # ==================================
        # FOOTER
        # ==================================

        footer_style = ParagraphStyle(
            "Footer",
            parent=normal_style,
            alignment=TA_CENTER,
            textColor=GREY,
            fontSize=8,
            leading=12,
        )

        elements.append(
            Paragraph(
                "<b>Thank you for your payment!</b><br/>"
                "This is a computer-generated payment receipt.",
                footer_style,
            )
        )

        # ==================================
        # GENERATE PDF
        # ==================================

        document.build(elements)

        response = HttpResponse(
            buffer.getvalue(),
            content_type="application/pdf",
        )

        response["Content-Disposition"] = (
            f'attachment; filename="{bill.bill_number}.pdf"'
        )

        return response
