# Employee Management System (EMS)

A web-based Employee Management System developed using **React, TypeScript, Vite, Chakra UI v3, React Router DOM, and Supabase**. The system provides employee record management, user authentication, role-based access control, and secure handling of employee information.

---

## 👥 Project Team Members

| No. | Name |
|---|---|
| 1 | Bataller, Princess Jodelle |
| 2 | Canete, Shannen |
| 3 | Davis, Rosetine Jane |
| 4 | Delos Ama, Angel |
| 5 | Latonio, Mayomi Franz |

---

## 📌 Project Overview

The Employee Management System (EMS) is designed to simplify employee record management through a centralized web-based platform.

It allows authorized administrators to manage employee records while providing restricted access to non-administrator users. The system emphasizes data confidentiality, authentication, role-based authorization, and secure storage of employee information.

### Objectives

- Develop a centralized platform for employee information management.
- Implement secure user authentication and authorization.
- Provide role-based access for administrators and non-administrators.
- Protect sensitive employee information through encryption.
- Implement input validation to maintain accurate employee records.
- Apply database security policies to prevent unauthorized access.

---

## ✨ Key Features

### 1. User Authentication
- Secure login and logout.
- Authenticated user sessions.
- Protected application routes.
- Session-based access control.

### 2. Role-Based Access Control

**Administrator**
- Access the Dashboard.
- View complete employee information.
- Add new employees.
- Update employee records.
- Delete employee records.
- Access User Management.
- Add and manage authorized users.

**Non-Administrator**
- Access the Dashboard.
- View permitted employee information.
- View employee names.
- Cannot view employee email addresses and phone numbers.
- Cannot add, edit, or delete employee records.
- Cannot access User Management.

### 3. Employee Management
- Add employee records.
- View employee information.
- Update existing records.
- Delete employee records.
- Alphabetical employee sorting.
- Employee information validation.

### 4. Data Security
- Supabase Row Level Security (RLS).
- Role-based database permissions.
- AES-256-GCM phone number encryption.
- Server-side encryption and decryption through Supabase Edge Functions.
- Restricted access to sensitive employee information.

### 5. Dashboard
- Centralized application interface.
- Employee management navigation.
- Role-based navigation and access.

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| React | Frontend development |
| TypeScript | Type safety |
| Vite | Development server and build tool |
| Chakra UI v3 | User interface components |
| React Router DOM | Application routing |
| Supabase | Backend, database, and authentication |
| PostgreSQL | Relational database |
| Supabase Edge Functions | Server-side phone encryption |
| AES-256-GCM | Phone number encryption |
| GitHub | Source code management |
| Vercel | Frontend hosting |

---

## 📂 Project Structure

```text
employee-management-system/
│
├── public/
│
├── src/
│   ├── components/
│   │   ├── Layout/
│   │   ├── Employees/
│   │   └── dialogs/
│   │
│   ├── context/
│   │   └── AuthContext.tsx
│   │
│   ├── hooks/
│   │   └── useEmployees.ts
│   │
│   ├── pages/
│   │   ├── Authentication/
│   │   └── Protected/
│   │
│   ├── routes/
│   │   └── Router.tsx
│   │
│   ├── types/
│   │
│   └── utils/
│
├── supabase/
│   ├── functions/
│   │   └── phone-crypto/
│   │       └── index.ts
│   │
│   └── security_policies.sql
│
├── .env.example
├── .gitignore
├── package.json
├── README.md
├── RISK_ASSESSMENT.md
└── vercel.json
```

---

## 🌐 Available Application Routes

| Route | Page / Behavior | Access |
|---|---|---|
| `/login` | Login page | Public |
| `/dashboard` | Dashboard | Authenticated users |
| `/employees` | Employee Management | Authenticated users |
| `/users` | User Management | Administrators only |
| `/` | Redirects to Dashboard | Based on authentication |
| `*` | Redirects to Dashboard | Based on authentication |

---

## 🚀 Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/dens-cm/employee-management-system.git
cd employee-management-system
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Supabase

Create a project through [Supabase](https://supabase.com/).

Obtain the following credentials from your Supabase project:

- Project URL
- Publishable key or legacy anon key

Create a `.env` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

**Security reminder:** Never commit `.env` files, encryption keys, or service-role credentials to GitHub.

### 4. Configure the Database

The application uses two primary tables:

**ems-employees**

| Column | Data Type | Description |
|---|---|---|
| id | UUID | Employee identifier |
| f_name | TEXT | First name |
| m_name | TEXT | Middle name |
| l_name | TEXT | Last name |
| ext_name | TEXT | Name extension |
| email | TEXT | Employee email |
| phone | TEXT | Encrypted phone number |
| created_at | TIMESTAMPTZ | Record creation timestamp |

**ems-users**

| Column | Data Type | Description |
|---|---|---|
| id | UUID | User identifier |
| full_name | TEXT | User's full name |
| email | TEXT | Login email |
| is_admin | BOOLEAN | Administrator role |
| created_at | TIMESTAMPTZ | Record creation timestamp |

Enable Row Level Security (RLS) on both tables.

**Important:** Do not use unrestricted public CRUD policies. Use the secured policies provided in `supabase/security_policies.sql`.

Execute the security policies after creating the required tables and configuring the initial administrator account.

### 5. Configure Supabase Edge Functions

The application uses a Supabase Edge Function named `phone-crypto` for server-side phone number encryption and decryption.

Function location:

```text
supabase/functions/phone-crypto/index.ts
```

Deploy using the Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_ID
npx supabase functions deploy phone-crypto
```

Configure the following secrets in Supabase Edge Function Secrets:

| Secret | Purpose |
|---|---|
| `PHONE_ENCRYPTION_KEY` | Current AES-256-GCM encryption key |
| `OLD_PHONE_ENCRYPTION_KEY` | Previous key used for migration and legacy decryption |

The encryption keys must remain server-side and must never be exposed through frontend environment variables.

### 6. Run the Application

Start the development server:

```bash
npm run dev
```

Open the local development URL provided by Vite.

### 7. Build and Validate

Run the production build:

```bash
npm run build
```

Run ESLint:

```bash
npm run lint
```

---

## 🔐 System Security and Risk Assessment Plan

### 1. Purpose

The Qualitative Risk Assessment Plan identifies potential threats and vulnerabilities affecting the Employee Management System.

It evaluates the likelihood and impact of each identified risk and establishes appropriate mitigation measures to protect employee information, maintain database integrity, and ensure system availability
