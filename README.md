
# CampusFind - MSA University Lost and Found

## Project Overview

CampusFind is a web-based lost and found management
system designed for MSA University students.

Students can report lost or found belongings, search
existing reports, and view item statuses. An authorized
administrator manages reports and coordinates item returns.

## Course

- Course: CSE362c / CSE5531 - Web Design Concepts
- Semester: Fall 2026
- Student: Eyad Sherif Abdelmaksoud
- Project type: Individual

## Technologies

- HTML5
- CSS3
- JavaScript
- Node.js
- Express.js
- SQLite
- Git and GitHub

## Prerequisites

- Node.js with the built-in node:sqlite module
- npm
- Git
- A modern web browser

Developed and tested using Node.js v26.15.1 on Windows.

## Setup and Running Instructions

1. Clone the repository:

   git clone https://github.com/EyadSherif01/lost-and-found-management-system.git

2. Open the project folder:

   cd lost-and-found-management-system

3. Install dependencies:

   npm ci

4. Copy .env.example to a new file named .env.

5. Set your administrator username and password in .env.

6. Start the application:

   node --env-file=.env server.js

7. Open:

   http://localhost:3000

The SQLite database and required table are created
automatically when the server starts.

## Required User Journeys

### J1 - Browse and Discover

Students browse reports and search by item name or
location. They can filter by report type and status.

### J2 - Create or Submit

Students submit a lost or found item report.
The server validates the input and saves a persistent
record in SQLite.

### J3 - Review or Update

An authorized administrator can access reporter contact
details, mark returned items, and delete invalid reports.

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /api/items | Browse and search reports |
| GET | /api/items/:id | View one report |
| POST | /api/items | Create report |
| POST | /api/login | Administrator login |
| GET | /api/admin/items | View private report details |
| PATCH | /api/items/:id/status | Mark item as returned |
| DELETE | /api/items/:id | Delete report |
| POST | /api/logout | End admin session |

## Security Controls

- Server-side input validation
- Parameterized SQL queries
- Administrator authorization
- Expiring session tokens
- Private reporter contact information
- Environment variables for administrator credentials
- Safe rendering of text using textContent

## Testing

Start the server and open another terminal.

Run the automated regression tests using:

    node --env-file=.env test.js

The tests cover browsing, creation, validation, searching,
privacy, authorization, login, updates, business rules,
deletion and logout.

Testing evidence is provided in the evidence directory.

## Sample Data

The application starts with an empty database on a fresh setup.

Sample reports can be created using the Report an Item form:

- AirPods, Lost, D101
- Wallet, Lost, Food Court beside Padel
- Calculator, Found, C112

Use fictional student contact information with the
@msa.edu.eg email format for demonstration.

## Limitations

- The system is designed for local academic demonstration.
- Students provide their own contact information.
- University email ownership is not independently verified.
- Item ownership is verified manually by the administrator.
- No automated emails, image uploads or live chat.

