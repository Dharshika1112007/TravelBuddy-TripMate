# ✈️ TravelBuddy — TripMate

### Travel Together. Split Smart. Settle Easy.

**TravelBuddy (TripMate)** is a full-stack trip expense management application designed to simplify the way friends manage shared travel expenses.

Planning a trip with friends is exciting, but tracking who paid, who owes whom, splitting restaurant bills and managing repayments can become complicated.

TravelBuddy solves this problem through a centralized platform where users can create trips, invite friends, record shared expenses, calculate individual balances, split itemized restaurant bills with GST and track settlements.

Built using **React.js, Node.js, Express.js and MongoDB**, the application combines a responsive user interface with persistent backend storage and practical expense-management functionality.

---

## 🌐 Project Overview

| Property | Details |
|---|---|
| Project Name | TravelBuddy — TripMate |
| Project Type | Full-Stack Web Application |
| Frontend | React.js |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT-based authentication |
| API Architecture | REST API |
| Frontend Build Tool | Vite |
| Styling | CSS |
| Icons | Lucide React |
| Source Control | Git and GitHub |
| Deployment Platform | Render (planned) |

**GitHub Repository:**  
https://github.com/Dharshika1112007/TravelBuddy-TripMate

**Live Application:** Coming soon.

---

## ✨ Features

### 1. User Authentication and Account Management

- User registration and login.
- Password-based authentication.
- JWT-based authentication for protected operations.
- Authenticated API requests.
- User profile and settings access.
- Logout functionality.

### 2. Trip Creation and Management

Create and organize trips with friends.

- Create a trip with a trip name and destination.
- Add trip start and end dates.
- Add multiple friends to a trip.
- View existing trips.
- Manage expenses associated with individual trips.
- Maintain trip ownership and membership information.

### 3. Friend Invitations

Collaborate with other registered users.

- Invite friends using their registered email addresses.
- View received invitations.
- Accept or reject trip invitations.
- Track pending, accepted and rejected invitations.
- Add accepted users to the corresponding trip.
- Restrict trip access to the creator and accepted members.

### 4. Flexible Expense Splitting

Record shared expenses without forcing every expense to be divided equally among all trip members.

For each expense, users can:

- Enter an expense description.
- Specify the total amount.
- Select the person who paid.
- Select all trip members or only specific participants.
- Automatically calculate each participant's share.
- Store expense information for future reference.

This supports situations where only some members participate in an activity or purchase.

### 5. Friends and Financial Dashboard

Get a clear overview of the group's financial situation.

For each trip member, the application displays:

- Total amount paid.
- Actual expense share.
- Net balance.
- Whether the member should receive money or owes money.

The dashboard makes it easier to understand the financial position of every participant.

### 6. Minimum Transaction Settlement

Avoid unnecessary repayment transactions.

TravelBuddy calculates simplified transfers between members with outstanding balances.

Instead of requiring every person to repay every other person individually, the settlement calculation matches members who owe money with members who should receive money.

The objective is to settle all balances with fewer transactions.

### 7. Itemized Restaurant Bill Splitting

Split restaurant bills based on what each person actually ordered.

Features include:

- Add individual food items.
- Enter item prices.
- Assign items to specific participants.
- Apply different GST percentages to different items.
- Calculate item-level tax.
- Distribute item costs and applicable tax among assigned participants.
- Calculate individual totals accurately.

This avoids unfairly splitting an entire restaurant bill equally when members order different items.

### 8. Settlement Tracking

Keep track of repayments between group members.

- Record repayments.
- Support partial repayments.
- Update remaining outstanding amounts.
- Track settlement progress.
- Provide direct UPI payment links and QR-based payment support.

### 9. Notifications and Search

- View pending trip invitations through the notification interface.
- Navigate application pages using search.
- Access account information through the profile menu.
- Navigate to settings and logout.

### 10. Responsive User Interface

- Responsive layouts for laptop and mobile screens.
- Sidebar-based navigation.
- Dashboard cards and financial summaries.
- Organized trip and expense information.
- Simple and intuitive user experience.

---

## 🧮 Expense Calculation and Settlement Logic

One of the important parts of TravelBuddy is its expense calculation system.

The application considers both the person who paid for an expense and the people who participated in it.

### A. Equal Expense Splitting

When an expense is shared equally among selected participants:

**Individual Share = Total Expense / Number of Participants**

Example:

A group of three friends shares an expense of ₹1,000.

| Member | Share |
|---|---:|
| Person A | ₹333.34 |
| Person B | ₹333.33 |
| Person C | ₹333.33 |
| **Total** | **₹1,000.00** |

The application distributes any remaining paise so that the sum of individual shares always matches the original expense.

### B. Flexible Participant Selection

Not every expense needs to involve every member of the trip.

Example:

A cab costs ₹900, but only three out of four friends use it.

The calculation is:

₹900 / 3 = ₹300 per participant.

Only the three selected participants receive a ₹300 expense share.

The fourth member is not charged for that expense.

### C. Net Balance Calculation

For every member:

**Net Balance = Total Amount Paid − Actual Expense Share**

Interpretation:

| Net Balance | Meaning |
|---|---|
| Positive | Member should receive money |
| Negative | Member owes money |
| Zero | Member is settled |

Example:

| Member | Paid | Share | Net Balance |
|---|---:|---:|---:|
| Aarav | ₹400 | ₹312 | +₹88 |
| Bhavya | ₹900 | ₹612 | +₹288 |
| Charan | ₹1,110 | ₹612 | +₹498 |
| Diya | ₹0 | ₹874 | -₹874 |

Diya owes ₹874 in total, while the other three members should receive money.

### D. Minimum Transaction Settlement

The settlement system uses outstanding positive and negative balances to determine repayment transfers.

For the example above:

| From | To | Amount |
|---|---|---:|
| Diya | Aarav | ₹88 |
| Diya | Bhavya | ₹288 |
| Diya | Charan | ₹498 |

After these transfers, all members' balances become zero.

The goal is to minimize the number of transfers needed to settle the group.

### E. Itemized Restaurant Bill and GST

Restaurant items can have different GST rates and different assigned participants.

For each item:

**GST Amount = Item Price × GST Rate / 100**

**Item Total = Item Price + GST Amount**

Example:

| Item | Price | GST | Total |
|---|---:|---:|---:|
| Thukpa | ₹600 | 5% | ₹630 |
| Special Platter | ₹400 | 18% | ₹472 |
| Water | ₹8 | 0% | ₹8 |
| **Total** | **₹1,008** | **₹102** | **₹1,110** |

Each item's total is distributed among the participants assigned to that item.

This ensures that users pay according to their actual orders rather than an arbitrary equal split.

### F. Partial Repayment

TravelBuddy supports partial settlements.

**Remaining Amount = Previous Outstanding Amount − Amount Repaid**

Example:

If a member owes ₹88 and repays ₹80:

₹88 − ₹80 = ₹8 remaining.

The remaining amount continues to be tracked until the debt is fully settled.

---

## 🗄️ Database Architecture

TravelBuddy uses MongoDB for persistent data storage and Mongoose for schema definition and database operations.

### Database Models

| Model | Responsibility |
|---|---|
| User | Stores registered user information and authentication details. |
| Trip | Stores trip name, destination, dates, creator, friends and members. |
| Expense | Stores expense details, payer, amount and participants. |
| Invitation | Stores invitation details, inviter, invited user and status. |
| Settlement | Stores repayment and settlement information. |

### Model Relationships

- One user can create multiple trips.
- A trip can have multiple members.
- A trip can contain multiple expenses.
- An expense is associated with a payer and selected participants.
- Invitations connect users with trips.
- Settlements track repayments between members.

### Invitation Status

Invitations support three states:

- `pending`
- `accepted`
- `rejected`

Accepted invitations add the invited user to the trip's membership.

---

## 🏗️ Application Architecture

The application follows a frontend-backend architecture.

```text
                 USER
                   |
                   v
          REACT FRONTEND
             (Vite)
                   |
                   | HTTP / REST API
                   | JWT Authentication
                   v
          EXPRESS BACKEND
             (Node.js)
                   |
             API ROUTES
                   |
             AUTH MIDDLEWARE
                   |
                   v
             MONGOOSE ODM
                   |
                   v
              MONGODB
          Persistent Storage
```

### Frontend Responsibilities

- User interface and navigation.
- Authentication screens.
- Trip creation and management.
- Expense entry and splitting.
- Financial dashboards.
- Itemized bill management.
- Settlement tracking.
- Communication with backend APIs.

### Backend Responsibilities

- Authentication and authorization.
- Trip creation and retrieval.
- Invitation management.
- Expense operations.
- Balance and settlement operations.
- Database communication.
- Protected API endpoints.

---

## 📁 Project Structure

```text
TravelBuddy/
│
├── backend/
│   │
│   ├── Routes/
│   │   └── authRoutes.js
│   │
│   ├── middleware/
│   │   └── authMiddleware.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Trip.js
│   │   ├── Expense.js
│   │   ├── Invitation.js
│   │   └── Settlement.js
│   │
│   ├── server.js
│   ├── package.json
│   └── .gitignore
│
├── frontend/
│   │
│   ├── public/
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   └── Auth.jsx
│   │   │
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── CreateTrip.jsx
│   │   ├── CreateTrip.css
│   │   ├── MyTrips.jsx
│   │   ├── Expenses.jsx
│   │   ├── Friends.jsx
│   │   ├── Invitation.jsx
│   │   ├── ItemizedExpense.jsx
│   │   ├── SettleUp.jsx
│   │   ├── Settings.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   │
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## ⚙️ Installation and Local Setup

### Prerequisites

Make sure the following are installed:

- Node.js
- npm
- Git
- MongoDB Atlas account or a MongoDB instance
- Visual Studio Code

### 1. Clone the Repository

```bash
git clone https://github.com/Dharshika1112007/TravelBuddy-TripMate.git
```

Navigate into the project:

```bash
cd TravelBuddy-TripMate
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `backend` directory.

Add the required configuration:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Use your actual MongoDB connection string and a strong, private JWT secret.

Never commit real credentials or `.env` files to GitHub.

### 4. Start the Backend Server

```bash
node server.js
```

The backend should connect to MongoDB and start on port 5000, unless another port is configured.

### 5. Install Frontend Dependencies

Open a second terminal and navigate to the frontend:

```bash
cd frontend
npm install
```

### 6. Start the Frontend

```bash
npm run dev
```

Vite will display a local development URL in the terminal.

Open that URL in your browser to access TravelBuddy.

---

## 🔐 Security and Data Protection

Security and data protection are important parts of the application.

- JWT-based authentication for protected API operations.
- Authentication middleware to validate incoming requests.
- Password-based account authentication.
- Environment variables for sensitive configuration.
- `.gitignore` rules to exclude dependency folders and environment secrets.
- Trip access restricted to trip creators and accepted members.
- Invitation validation to prevent unauthorized membership changes.

**Important:** Never publish database credentials, JWT secrets, passwords or private environment configuration.

---

## 🧪 Example Use Case

Imagine four friends planning a trip together.

1. One member creates a trip and adds the group.
2. Members are invited to join.
3. Each member records expenses and selects who participated.
4. TravelBuddy calculates individual shares.
5. The dashboard displays each person's contributions and balances.
6. Restaurant bills can be split item by item with different GST rates.
7. The settlement section calculates repayment transfers.
8. Members record full or partial repayments until the group is settled.

The result is a transparent and organized way to manage shared travel expenses.

---

## 🚀 Deployment

The deployment setup is planned around the following services:

| Component | Platform |
|---|---|
| Source Code | GitHub |
| Frontend Hosting | Render |
| Backend Hosting | Render |
| Database Hosting | MongoDB Atlas |

The deployed frontend will communicate with the backend through its public API URL, while the backend connects to the cloud MongoDB database.

**Deployment status:** In progress.

**Live Application:** To be added.

**Backend API URL:** To be added.

---

## 🔮 Future Improvements

Potential enhancements include:

- Email notifications for trip invitations.
- Advanced expense analytics and visual reports.
- Exportable trip expense summaries.
- More flexible custom expense allocation.
- Additional payment integrations.
- Improved activity history and notification tracking.
- Enhanced mobile experience.

---

## 🎯 Project Objective

TravelBuddy aims to make group travel expense management simple, accurate and transparent.

The project brings together authentication, trip management, collaborative invitations, flexible expense splitting, itemized billing, GST calculations, balance tracking and repayment management in a single full-stack web application.

It demonstrates practical implementation of:

- React component-based frontend development.
- REST API development using Express.js.
- MongoDB data modelling with Mongoose.
- Authentication and authorization.
- Financial calculation and rounding logic.
- Responsive web design.
- Full-stack application architecture.

---

## 👩‍💻 Developer

**Developed by:** Dharshika

**Project:** TravelBuddy — TripMate

**Domain:** Full-Stack Web Development

**GitHub:** [Dharshika1112007](https://github.com/Dharshika1112007)

---

### ❤️ Made for better trips and smarter expense sharing.

**TravelBuddy — Travel Together. Split Smart. Settle Easy.**
