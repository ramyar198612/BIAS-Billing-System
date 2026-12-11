
# BIAS – Billing, Invoice and Accounting System

## Phase 1 – Frontend Application

BIAS (Billing, Invoice and Accounting System) is a web-based billing and business management application designed to manage customers, invoices, bills, quotations and monthly financial reports.

Phase 1 contains the frontend application. It uses mock data and a centralized service layer. The Django REST API backend will be integrated in Phase 2.

## Technology Stack

- React 18
- Vite 5
- Tailwind CSS 3
- React Router DOM 6
- Lucide React
- JavaScript (ES6+)

## Main Features

### Dashboard
- Overview of invoices, bills and quotations.
- Summary cards.
- Recent invoice and quotation information.
- Monthly business summary.

### Invoice Management
- Create invoices.
- Add and remove invoice line items.
- Calculate subtotal, GST and grand total.
- View and search invoices.
- View invoice details.

### Bill Management
- Create bills.
- Add multiple items.
- Calculate GST and total amount.
- View and search bills.

### Manual Bill Management
- Create manual bills.
- Enter customer and business details.
- Enter bill date, description and amount.
- Manage payment status.

### Quotation Management
- Create quotations.
- Set quotation validity dates.
- Manage quotation statuses:
  - Draft
  - Sent
  - Accepted
  - Rejected
  - Expired

### Customer Management
- Add customers.
- Edit customer details.
- Delete customers.
- Search customers.
- Reuse saved customer information.

### Monthly Invoice Report
- Filter reports by month.
- Filter by date range.
- Filter by payment status.
- Filter by GST and Non-GST.
- Excel export interface.

### User Interface
- Responsive navigation sidebar.
- Mobile navigation drawer.
- Reusable UI components.
- Form validation.
- Toast notifications.
- Search and data tables.

## Project Structure

```text
BIAS_FRONTEND/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .gitignore
├── README.md
├── API_CONTRACT.md
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── data/
    │   └── mockData.js
    ├── utils/
    │   ├── calc.js
    │   └── Toast.jsx
    ├── services/
    │   ├── api.js
    │   ├── customerService.js
    │   ├── invoiceService.js
    │   ├── billService.js
    │   ├── quotationService.js
    │   └── reportService.js
    ├── components/
    │   ├── Layout.jsx
    │   ├── DataTable.jsx
    │   ├── LineItemsTable.jsx
    │   └── ui/
    │       ├── Button.jsx
    │       ├── Card.jsx
    │       ├── Input.jsx
    │       ├── Select.jsx
    │       ├── Modal.jsx
    │       └── StatusBadge.jsx
    └── pages/
        ├── Dashboard.jsx
        ├── CreateInvoice.jsx
        ├── ViewInvoices.jsx
        ├── CreateBill.jsx
        ├── ViewBills.jsx
        ├── CreateManualBill.jsx
        ├── ManualBills.jsx
        ├── CreateQuotation.jsx
        ├── ViewQuotations.jsx
        ├── Customers.jsx
        └── MonthlyInvoiceReport.jsx
```

## Installation and Setup

### Requirements

- Node.js 18 or above
- npm
- Visual Studio Code

### 1. Install dependencies

```bash
npm install
```

### 2. Start development server

```bash
npm run dev
```

Open the application:

http://localhost:5173

### 3. Production build

```bash
npm run build
```

### 4. Preview production build

```bash
npm run preview
```

## Application Routes

| Route | Page |
|---|---|
| `/` | Dashboard |
| `/invoices/create` | Create Invoice |
| `/invoices` | View Invoices |
| `/bills/create` | Create Bill |
| `/bills` | View Bills |
| `/manual-bills/create` | Create Manual Bill |
| `/manual-bills` | Manual Bills |
| `/quotations/create` | Create Quotation |
| `/quotations` | View Quotations |
| `/customers` | Customers |
| `/reports/monthly` | Monthly Invoice Report |

## Mock Data and API Integration

Phase 1 uses mock data for frontend development and testing.

The mock data is maintained separately in:

- `src/data/mockData.js`
- `src/services/`

The service layer separates frontend components from backend API communication.

For Phase 2 integration:

1. Develop the Django REST Framework backend.
2. Configure the API base URL.
3. Set `USE_MOCK = false` in `src/services/api.js`, if supported by the supplied implementation.
4. Connect the frontend services to the backend endpoints.
5. Implement JWT authentication.

Refer to `API_CONTRACT.md` for the planned API endpoints and data formats.

## Phase 2 – Planned Backend Features

- Django REST Framework backend.
- PostgreSQL database.
- JWT authentication.
- Customer and company management.
- Invoice and bill management.
- Automatic document numbering.
- PDF generation.
- Excel report export.
- Email notifications.
- Backend validation and permissions.

## Project Status

**Phase 1 – Frontend Development**

The frontend is designed to operate with mock data. Backend integration, real PDF generation, real Excel export and email delivery are planned for Phase 2.
