# Boarding Buddy 🏠🎓

Boarding Buddy is a specialized web application designed to bridge the gap between university undergraduates looking for accommodation and landlords renting out properties. The platform restricts searches to a **2km perimeter** around registered universities, ensuring students find convenient, walkable housing while simplifying the listing process for property owners.

---

## 🚀 Features

### For Undergraduates
* **Proximity Search:** Find available boarding places strictly within a 2km radius of selected universities.
* **Map Integration & Directions:** View property locations visually and get real-time directions via Google Maps.
* **Feedback System:** Leave reviews and ratings on properties to help peers make informed decisions.

### For Landlords / Renters
* **Effortless Publishing:** Quickly list properties with details, pricing, and location pinning.
* **In-App Management:** Easily manage active listings and view tenant feedback.

### Intelligent Moderation
* **AI-Powered Trust Gate:** An integrated AI tool that automatically evaluates, flags, and filters out fake or malicious comments to ensure platform integrity.

---

## 🛠️ Tech Stack

### Frontend
* **Framework:** Next.js (React)
* **Styling:** Tailwind CSS & shadcn/ui (Component Library)
* **Maps API:** Google Maps Platform (Maps & Directions)

### Backend & Database
* **Core Framework:** .NET Core Web API
* **Database:** PostgreSQL

### DevOps & Infrastructure
* **Containerization:** Docker
* **CI/CD Pipeline:** Jenkins

---

## 🏗️ Architecture Overview

The application follows a decoupled client-server architecture:

* **Frontend (Next.js):** Communicates via RESTful APIs with the .NET Core backend. Handles client-side geolocation and map rendering.
* **Backend (.NET Core):** Manages business logic, geospatial data verification (2km perimeter logic), and orchestrates the AI comment validation pipeline.
* **Database (PostgreSQL):** Stores relational data for users, listings, reviews, and university coordinates.

---

## 🚦 Getting Started

### Prerequisites
* [Node.js](https://nodejs.org/) (v18+ recommended)
* [.NET SDK](https://dotnet.microsoft.com/download) (v8.0+)
* [Docker Desktop](https://www.docker.com/products/docker-desktop/)
* [PostgreSQL](https://www.postgresql.org/) (if running locally without Docker)

### Installation & Local Setup

#### 1. Clone the Repository
```bash
git clone [https://github.com/your-username/boarding-buddy.git](https://github.com/your-username/boarding-buddy.git)
cd boarding-buddy
