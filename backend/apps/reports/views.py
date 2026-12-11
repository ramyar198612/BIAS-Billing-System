
from datetime import datetime
from decimal import Decimal

from django.http import HttpResponse

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from openpyxl import Workbook

from apps.invoices.models import Invoice
from apps.bills.models import Bill


def get_report_rows(filters):
    invoices = (
        Invoice.objects
        .select_related("customer")
        .prefetch_related("bills")
        .all()
    )

    bills = Bill.objects.select_related("customer").all()

    month = filters.get("month")
    date_from = filters.get("from")
    date_to = filters.get("to")
    status = filters.get("status")
    gst_filter = filters.get("gst")

    # MONTH FILTER
    if month:
        try:
            year, month_number = map(int, month.split("-"))

            start_date = datetime(year, month_number, 1).date()

            if month_number == 12:
                end_date = datetime(year + 1, 1, 1).date()
            else:
                end_date = datetime(year, month_number + 1, 1).date()

            invoices = invoices.filter(
                invoice_date__gte=start_date,
                invoice_date__lt=end_date,
            )

            bills = bills.filter(
                bill_date__gte=start_date,
                bill_date__lt=end_date,
            )

        except (ValueError, TypeError):
            raise ValueError("Month must be in YYYY-MM format.")

    # DATE FILTER
    if date_from:
        invoices = invoices.filter(invoice_date__gte=date_from)
        bills = bills.filter(bill_date__gte=date_from)

    if date_to:
        invoices = invoices.filter(invoice_date__lte=date_to)
        bills = bills.filter(bill_date__lte=date_to)

    # PAYMENT STATUS FILTER
    if status and str(status).strip().lower() not in (
        "all",
        "all statuses",
    ):
        invoices = invoices.filter(status__iexact=status)
        bills = bills.filter(status__iexact=status)

    # GST FILTER
    if gst_filter not in (None, ""):
        gst_value = str(gst_filter).lower()

        if gst_value in ("true", "1", "yes", "gst"):
            invoices = invoices.filter(gst_percent__gt=0)
            bills = bills.filter(gst_percent__gt=0)

        elif gst_value in ("false", "0", "no", "non-gst"):
            invoices = invoices.filter(gst_percent=0)
            bills = bills.filter(gst_percent=0)

        else:
            raise ValueError("GST filter must be true or false.")

    rows = []

    # INVOICE REPORT ROWS
    for invoice in invoices:
        total_amount = Decimal(str(invoice.total_amount or 0))
        paid_amount = Decimal(str(invoice.paid_amount or 0))

        pending_amount = max(
            total_amount - paid_amount,
            Decimal("0"),
        )

        # Get all payment bills linked to this invoice.
        related_bills = invoice.bills.all().order_by(
            "bill_date",
            "id",
        )

        bill_numbers = ", ".join(
            bill.bill_number
            for bill in related_bills
            if bill.bill_number
        )

        bill_dates = ", ".join(
            bill.bill_date.isoformat()
            for bill in related_bills
            if bill.bill_date
        )

        rows.append({
            "id": f"INV-{invoice.id}",
            "invoiceDate": invoice.invoice_date,
            "billDate": bill_dates,
            "invoiceNumber": invoice.invoice_number,
            "billNumber": bill_numbers,
            "customer": invoice.customer.name,
            "businessName": "BIAS",
            "amount": total_amount,
            "paidAmount": paid_amount,
            "pendingAmount": pending_amount,
            "paymentStatus": invoice.status,
            "gstInvoice": invoice.gst_percent > 0,
        })

    # BILL REPORT ROWS
    for bill in bills:
        total_amount = Decimal(str(bill.total_amount or 0))
        paid_amount = Decimal(str(bill.paid_amount or 0))

        pending_amount = max(
            total_amount - paid_amount,
            Decimal("0"),
        )

        rows.append({
            "id": f"BILL-{bill.id}",
            "invoiceDate": None,
            "billDate": bill.bill_date.isoformat() if bill.bill_date else "",
            "invoiceNumber": (
                bill.invoice.invoice_number
                if bill.invoice else ""
            ),
            "billNumber": bill.bill_number,
            "customer": bill.customer.name,
            "businessName": "BIAS",
            "amount": total_amount,
            "paidAmount": paid_amount,
            "pendingAmount": pending_amount,
            "paymentStatus": bill.status,
            "gstInvoice": bill.gst_percent > 0,
        })

    rows.sort(
        key=lambda row: str(
            row["invoiceDate"] or row["billDate"] or ""
        ),
        reverse=True,
    )

    return rows


class MonthlyReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            rows = get_report_rows(request.query_params)
            return Response(rows)

        except ValueError as exc:
            return Response(
                {"detail": str(exc), "errors": {}},
                status=400,
            )


class MonthlyReportExportView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            # Export exactly the same filtered report rows.
            rows = get_report_rows(request.data)

        except ValueError as exc:
            return Response(
                {"detail": str(exc), "errors": {}},
                status=400,
            )

        workbook = Workbook()
        sheet = workbook.active
        sheet.title = "Monthly Report"

        headers = [
            "ID",
            "Invoice Date",
            "Bill Date",
            "Invoice Number",
            "Bill Number",
            "Customer",
            "Business Name",
            "Amount",
            "Paid Amount",
            "Pending Amount",
            "Payment Status",
            "GST Invoice",
        ]

        sheet.append(headers)

        for row in rows:
            sheet.append([
                row["id"],
                (
                    row["invoiceDate"].isoformat()
                    if row["invoiceDate"]
                    else ""
                ),
                str(row["billDate"] or ""),
                row["invoiceNumber"],
                row["billNumber"],
                row["customer"],
                row["businessName"],
                float(row["amount"]),
                float(row["paidAmount"]),
                float(row["pendingAmount"]),
                row["paymentStatus"],
                "Yes" if row["gstInvoice"] else "No",
            ])

        # AUTO COLUMN WIDTH
        for column in sheet.columns:
            max_length = max(
                len(str(cell.value or ""))
                for cell in column
            )

            sheet.column_dimensions[
                column[0].column_letter
            ].width = min(max_length + 3, 50)

        response = HttpResponse(
            content_type=(
                "application/vnd.openxmlformats-officedocument."
                "spreadsheetml.sheet"
            )
        )

        response["Content-Disposition"] = (
            'attachment; filename="BIAS_Monthly_Report.xlsx"'
        )

        workbook.save(response)

        return response
