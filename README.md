# SSKD ERP – Tally-Style Web ERP System

SSKD ERP is a modern, enterprise-grade, web-based ERP (Enterprise Resource Planning) system inspired by Tally ERP. It is engineered for fully keyboard-driven, mouse-free, and high-efficiency business accounting and inventory management.

The system is built to allow operators to perform all day-to-day bookkeeping, master creation, voucher posting, and financial reporting without ever lifting their hands from the keyboard.

---

## 🚀 Key Features

### 🧠 Keyboard-First Architecture

* **Complete Mouse-Free Interface**: Navigate every page, button, form, and table using keyboard hotkeys.
* **Context-Aware Focus Handling**: Features a centralized Focus Manager and conflict resolution engine that ensures active overlays (like modals, dropdowns, and drawers) override global keyboard keybinds.
* **Visual Focus Rings**: High-visibility outline indicators allow the operator to track the focused element instantly.

### ⚡ Command Palette (`Ctrl + K`)

* **VS Code-Style Search Panel**: Open a fuzzy-search palette to navigate screens instantly.
* **Quick Command Triggers**: Quickly switch reports, create masters (ledgers/items), select active companies, or execute global system operations.

### 🧮 Built-in ERP Calculator (`F4`)

* **Floating Math Panel**: Instantly slide out a mathematical utility from the right edge.
* **Direct Input Injection**: Write complex arithmetic expressions (e.g. `25*1200`), press `Enter`, and the computed result is automatically pasted directly into the active form input (rate, quantity, or opening balance).
* **History Logs**: Keeps a ledger list of previous math operations.

### 📊 Comprehensive ERP Modules

* **Ledger Management**: Quick-create accounts under groups like Sundry Debtors, Sundry Creditors, Banks, and Cash.
* **Stock / Inventory System**: Register inventory items, units of measurement, opening quantities, and tracking rates.
* **Voucher Entry System**: Real-time invoice creation for Sales and Purchases. Uses Tally-style Excel line item grids that automatically append new rows when you tab out of the last column.
* **Financial Reports**: Built-in Profit & Loss account engines, weighted-average cost Stock Valuation summary, and Day Book logs supporting quick transaction deletions and automated balance-reverting triggers.

---

## ⌨️ Complete Keyboard Shortcut Guide

| Shortcut                   | Description                                            | Context       |
| -------------------------- | ------------------------------------------------------ | ------------- |
| **`F1`**                   | Open Company Selector Modal                            | Global        |
| **`F3`**                   | Edit Current Company Details                           | Global        |
| **`F4`**                   | Toggle Floating Calculator                             | Global        |
| **`F5`**                   | Reload Database Data                                   | Global        |
| **`F8`**                   | Switch to Sales Invoice Type                           | Voucher Page  |
| **`F9`**                   | Switch to Purchase Voucher Type                        | Voucher Page  |
| **`Alt + L`**              | Open "Create Ledger Account" Modal                     | Ledgers Page  |
| **`Alt + S`**              | Open "Add Stock Item" Modal                            | Ledgers Page  |
| **`Alt + A`**              | Add New Row to Particulars Grid                        | Voucher Page  |
| **`Alt + P`**              | Open Profit & Loss Account Tab                         | Reports Page  |
| **`Alt + R`**              | Open Stock Summary Book Tab                            | Reports Page  |
| **`Alt + D`**              | Open Day Book Voucher Log Tab                          | Reports Page  |
| **`Ctrl + K`**             | Toggle VS Code-style Command Palette                   | Global        |
| **`Ctrl + /`** / **`F11`** | Toggle Shortcut Help Cheat Sheet                       | Global        |
| **`Ctrl + Shift + D`**     | Toggle System Keyboard Engine Debugger                 | Global        |
| **`Ctrl + Enter`**         | Save, Post, and Submit Active Form                     | Forms         |
| **`Arrow Keys`**           | Move Selection Up/Down/Left/Right                      | Tables / Tabs |
| **`Enter`**                | Open Selected Item / Move to Next Input                | Forms / Lists |
| **`Shift + Enter`**        | Move to Previous Form Field                            | Forms         |
| **`Delete`**               | Delete Selected Ledger / Stock Item / Day Book Voucher | Tables        |
| **`Esc`**                  | Close Open Modal / Return to Dashboard                 | Global        |
| **`Ctrl + Q`**             | Safely Log Out of Session                              | Global        |

---

## 🏗️ Technology Stack

* **Frontend**: React.js / Next.js 14 (App Router)
* **Styling**: Tailwind CSS & Custom CSS variables
* **Backend**: Node.js / Express API
* **Database**: Supabase / PostgreSQL (utilizing custom DB-level SQL triggers to auto-update stock quantities and ledger current balances)
* **Deployment**: Fully optimized for Vercel (Frontend Serverless) and Docker containers (Backend API)

---

## 🧩 Architectural Design

The system runs on a central, custom-built keyboard engine:

1. **`KeyboardProvider`**: Mounts a single event listener on `window` to intercept and normalize keypress events.
2. **`ShortcutRegistry`**: Registers dynamic shortcuts from individual pages on mount and cleans them up on unmount.
3. **`ShortcutResolver`**: Resolves key combination conflicts by checking active scopes (e.g. key handlers for Modals run with high priority and suppress global screen handlers).
4. **`FocusManager`**: Intercepts `Tab` navigation to trap focus inside active dialogs (preventing keyboard focus from escaping behind modals).

---

## 🔮 Future Improvements

* **Multi-Tenant Accounts**: Multi-company workspaces connected to distinct database schemas.
* **Desktop Wrapper**: Packaged using Electron.js to deliver a native, offline-capable desktop application.
* **E-Invoicing Integration**: Automated GST and tax filing integrations.
* **AI Analytics**: Voice-to-action command bar inputs and automated financial summary predictions.

---

## 👨‍💻 Developer

**Built by:** Priyada R
**Project Type:** ERP / Advanced Cloud Accounting Application
**GitHub Profile:** [@Priyada-R](https://github.com/Priyada-R)

---

## 📌 Running the Project Locally

For instructions on environment variable configurations, database initialization, and launching the development servers locally, refer to the **Production Deployment Guide** (`production-deployment.md`).
