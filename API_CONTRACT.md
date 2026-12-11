
# BIAS – API Contract

## Phase 2 – Django REST Framework Backend Reference

This document defines the planned REST API contract for integrating the BIAS React frontend with a Django REST Framework backend.

The backend will use PostgreSQL for persistent storage.

## 1. General Conventions

- API Base URL: `/api`
- Content-Type: `application/json`
- Authentication: JWT Bearer Token
- Date format: `YYYY-MM-DD`
- Currency: INR
- Numeric monetary values should use decimal precision.
- List endpoints should support optional search parameters.

### Authentication Header

```http
Authorization: Bearer <access_token>
```

### Standard Error Response

```json
{
  "detail": "Human-readable error message",
  "errors": {
    "field_name": ["Validation error"]
  }
}
```

### HTTP Status Codes

| Code | Description |
|---|---|
| 200 | Successful request |
| 201 | Resource created |
| 400 | Validation error |
| 401 | Authentication required |
| 403 | Permission denied |
| 404 | Resource not found |
| 500 | Internal server error |

## 2. Authentication

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/login/` | Login |
| POST | `/auth/refresh/` | Refresh JWT |
| POST | `/auth/logout/` | Logout |

### Login Request

```json
{
  "username": "admin",
  "password": "secret"
}
```

### Login Response

```json
{
  "access": "jwt-access-token",
  "refresh": "jwt-refresh-token",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com"
  }
}
```

## 3. Customer Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/customers/` | List customers |
| POST | `/customers/` | Create customer |
| GET | `/customers/{id}/` | Retrieve customer |
| PUT | `/customers/{id}/` | Update customer |
| DELETE | `/customers/{id}/` | Delete customer |

List endpoint supports:

`?search=<customer_name_or_company_name>`

### Customer Request / Response

```json
{
  "id": 1,
  "name": "Arun Kumar",
  "company": "Arun Traders",
  "email": "arun@example.com",
  "mobile": "9876543210",
  "address": "12 Market Road",
  "state": "Tamil Nadu",
  "country": "India",
  "gstin": "33ABCDE1234F1Z5"
}
```

## 4. Invoice Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/invoices/` | List invoices |
| POST | `/invoices/` | Create invoice |
| GET | `/invoices/{id}/` | Retrieve invoice |
| PUT | `/invoices/{id}/` | Update invoice |
| DELETE | `/invoices/{id}/` | Delete invoice |
| GET | `/invoices/{id}/pdf/` | Download invoice PDF |

### Invoice Request

```json
{
  "invoiceNumber": "INV-2026-001",
  "invoiceDate": "2026-12-08",
  "customerId": 1,
  "email": "arun@example.com",
  "mobile": "9876543210",
  "address": "12 Market Road",
  "country": "India",
  "paymentInfo": "Bank Transfer",
  "gstPercent": 18,
  "items": [
    {
      "description": "Consulting",
      "quantity": 2,
      "rate": 10000
    }
  ]
}
```

### Invoice Response

```json
{
  "id": 1,
  "invoiceNumber": "INV-2026-001",
  "invoiceDate": "2026-12-08",
  "customer": "Arun Traders",
  "customerId": 1,
  "amount": 23600,
  "gst": 18,
  "status": "Paid"
}
```

Payment status values:

- Paid
- Partially Paid
- Unpaid

## 5. Bill Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/bills/` | List bills |
| POST | `/bills/` | Create bill |
| GET | `/bills/{id}/` | Retrieve bill |
| PUT | `/bills/{id}/` | Update bill |
| DELETE | `/bills/{id}/` | Delete bill |

### Bill Request

```json
{
  "billNumber": "BILL-2026-001",
  "billDate": "2026-12-08",
  "customerId": 1,
  "notes": "Thank you",
  "gstPercent": 18,
  "items": [
    {
      "description": "Service A",
      "quantity": 1,
      "rate": 10000
    }
  ]
}
```

### Bill Response

```json
{
  "id": 1,
  "billNumber": "BILL-2026-001",
  "billDate": "2026-12-08",
  "customer": "Arun Traders",
  "customerId": 1,
  "amount": 11800,
  "gst": 18,
  "status": "Paid"
}
```

## 6. Manual Bill Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/manual-bills/` | List manual bills |
| POST | `/manual-bills/` | Create manual bill |
| GET | `/manual-bills/{id}/` | Retrieve manual bill |
| PUT | `/manual-bills/{id}/` | Update manual bill |
| DELETE | `/manual-bills/{id}/` | Delete manual bill |

### Manual Bill Request

```json
{
  "billNumber": "MB-2026-001",
  "billDate": "2026-12-08",
  "customerId": 2,
  "customerName": "Sharma Enterprises",
  "customerMobile": "9812345678",
  "description": "Repair job",
  "amount": 2360,
  "status": "Paid"
}
```

## 7. Quotation Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/quotations/` | List quotations |
| POST | `/quotations/` | Create quotation |
| GET | `/quotations/{id}/` | Retrieve quotation |
| PUT | `/quotations/{id}/` | Update quotation |
| DELETE | `/quotations/{id}/` | Delete quotation |
| GET | `/quotations/{id}/pdf/` | Download quotation PDF |

### Quotation Request

```json
{
  "quotationNumber": "QT-2026-001",
  "quotationDate": "2026-12-08",
  "validityDate": "2027-01-08",
  "customerId": 1,
  "gstPercent": 18,
  "status": "Sent",
  "notes": "Valid for 30 days",
  "items": [
    {
      "description": "Project X",
      "quantity": 1,
      "rate": 30000
    }
  ]
}
```

### Quotation Status Values

- Draft
- Sent
- Accepted
- Rejected
- Expired

## 8. Monthly Invoice Report

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/reports/monthly/` | Retrieve monthly invoice and bill report |
| POST | `/reports/monthly/export/` | Export report to Excel |

### Query Parameters

| Parameter | Format / Values |
|---|---|
| month | `YYYY-MM` |
| from | `YYYY-MM-DD` |
| to | `YYYY-MM-DD` |
| status | Paid / Partially Paid / Unpaid |
| gst | gst / non-gst |

### Report Response

```json
[
  {
    "id": "INV-1",
    "invoiceDate": "2026-12-08",
    "billDate": "",
    "invoiceNumber": "INV-2026-001",
    "billNumber": "",
    "customer": "Arun Traders",
    "businessName": "Arun Traders",
    "amount": 23600,
    "paymentStatus": "Paid",
    "gstInvoice": true
  }
]
```

### Excel Export Request

```json
{
  "month": "2026-12",
  "status": "Paid"
}
```

Expected response:

```json
{
  "url": "https://example.com/report.xlsx"
}
```

The backend may alternatively return an XLSX binary file.

## 9. Email Notifications

Planned backend email events:

- Invoice created.
- Invoice sent to customer.
- Quotation created or sent.
- Payment received.
- Payment status updated.

Email delivery should be configurable using environment variables. The backend should maintain email delivery logs and report sending failures.

### Optional Email Endpoint

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/email/send/` | Send invoice or quotation email |

## 10. Company Settings

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/company/` | Retrieve company details |
| PUT | `/company/` | Update company details |

Company information may include:

- Business name
- Company logo
- Address
- Email
- Mobile number
- GSTIN
- CIN
- Bank and payment details

## 11. Business Rules

1. Invoice and quotation numbers must be generated automatically by the backend.
2. Customer records must be reusable across invoices, bills and quotations.
3. GST classification must be based on the actual applied GST percentage:
   - 0% GST = Non-GST
   - Greater than 0% GST = GST
4. Payment statuses must support Paid, Partially Paid and Unpaid.
5. Quotation validity must be checked against the current date.
6. Monthly reports must respect all selected filters.
7. Excel export must use the same filters as the displayed report.
8. Monetary calculations must use decimal precision.
9. Backend validation must be applied to all incoming data.
10. Authenticated APIs must enforce appropriate user permissions.

## 12. Phase 2 Implementation Scope

- Django REST Framework.
- PostgreSQL database.
- JWT authentication.
- Customer management.
- Invoice and bill management.
- Manual bill management.
- Quotation management.
- Automatic document numbering.
- PDF generation.
- Excel report export.
- Email notifications.
- Company settings.
- API validation and permissions.

---

**End of API Contract – BIAS Phase 2**
