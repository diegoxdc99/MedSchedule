# MedSchedule Pro 💊

![Coverage](https://img.shields.io/badge/coverage-95%25%2B-brightgreen)
![License](https://img.shields.io/badge/license-MIT-blue)
![Docker Pulls](https://img.shields.io/docker/pulls/diegoxdc99/medschedule)
![Build Status](https://github.com/diegoxdc99/MedSchedule/actions/workflows/ci.yml/badge.svg)

A modern, production-ready web application for generating, tracking, and exporting medication schedules. Designed with a focus on usability, accessibility, and clean aesthetics.

![Application Preview](docs/images/Screenshot-app.png)

## ✨ Features

- **📅 Smart Scheduling**: Calculate doses by duration (days) or fixed quantity.
- **🧴 Several Medications**: Combine the treatments of a patient in one timeline, and edit or remove each one.
- **💊 Dose Tracking**: Mark doses as taken with interactive checkboxes and progress tracking.
- **💾 Local Persistence**: Your schedule and progress stay in your browser after a reload, and never leave your device.
- **📄 PDF Export**: Generate professional, printable schedules in 1 or 2-column layouts.
- **📆 Calendar Integration**: Download an .ics file with every dose, ready to import into Google Calendar, Outlook or Apple Calendar.
- **🌙 Dark/Light Theme**: First-class dark mode support with system preference detection.
- **🌍 Internationalization**: Fully localized in English and Spanish.
- **⏰ Flexible Time Formats**: Toggle seamlessly between 12h/24h time display.
- **👀 Readable by Design**: The next dose comes first, doses are grouped by day, and the typeface is made for low vision.

## 🚀 Quick Start

### Prerequisites

- **Node.js** 26.x (26.13 or later)
- **pnpm** 12.x
- **Docker** (optional)

### Installation

```bash
# Clone the repository
git clone https://github.com/diegoxdc99/MedSchedule.git

# Install dependencies
pnpm install

# Start the development server
pnpm dev
```

Visit `http://localhost:5173` to see the app in action.

## 🐳 Docker Deployment

You can run MedSchedule instantly using Docker:

```bash
# Using Docker Compose (Recommended)
docker-compose up -d --build

# Or using Docker Run
docker run -p 3000:80 diegoxdc99/medschedule:latest
```

Access the app at `http://localhost:3000`.

## 🛠️ Tech Stack

Built with a cutting-edge stack for performance and developer experience:

| Category | Technology |
| :--- | :--- |
| **Framework** | React 19 + TypeScript 6.0 |
| **Bundler** | Vite 8 |
| **Styling** | TailwindCSS 4 |
| **State** | Zustand 5 |
| **i18n** | i18next |
| **Dates** | date-fns 4 |
| **PDF** | jsPDF + html2canvas |
| **Testing** | Vitest + React Testing Library |
| **Container** | Docker + Nginx |

## 🧪 Testing

We ensure reliability with a comprehensive test suite:

```bash
# Run all unit and integration tests
pnpm test

# Run tests in watch mode for development
pnpm test:watch

# Generate coverage report
pnpm test:coverage
```

## 📁 Project Structure

```bash
src/
├── components/         # Reusable React UI components
├── store/              # Global state management (Zustand)
├── utils/              # Business logic, date helpers, and PDF generation
├── i18n/               # Localization files (en/es)
├── __tests__/          # Unit and Component tests
└── test/               # Test configuration and setup
```

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
