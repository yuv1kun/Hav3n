# Haven - Smart Disaster Response Platform

<div align="center">
  <img src="public/haven-logo.png" alt="Haven Logo" width="180">
  
  <p align="center">
    <strong>Empowering Communities Through Smart Disaster Response</strong>
  </p>
  
  <p align="center">
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#architecture">Architecture</a> •
    <a href="#getting-started">Getting Started</a> •
    <a href="#hardware-integration">Hardware Integration</a> •
    <a href="#authors">Authors</a>
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/React-18.3.1-blue?logo=react" alt="React">
    <img src="https://img.shields.io/badge/TypeScript-5.5.3-blue?logo=typescript" alt="TypeScript">
    <img src="https://img.shields.io/badge/Vite-5.4.2-646CFF?logo=vite" alt="Vite">
    <img src="https://img.shields.io/badge/Tailwind-3.4.1-38B2AC?logo=tailwind-css" alt="Tailwind CSS">
    <img src="https://img.shields.io/badge/Arduino-ESP32-00979D?logo=arduino" alt="Arduino ESP32">
  </p>
</div>

---

## Overview

Haven is a comprehensive disaster response platform designed to save lives and protect communities through early detection, real-time monitoring, and coordinated response to natural disasters. The platform combines IoT sensor networks, AI-powered predictive analytics, and community engagement tools to create a robust disaster management ecosystem.

![Haven Dashboard](public/dashboard-preview.png)

## Features

### 🚨 Real-time Monitoring
- Network of IoT sensors continuously monitoring environmental conditions
- Instant detection of seismic activity, water levels, and temperature changes
- Real-time alerts and notifications for potential hazards

### 🧠 Predictive Analytics
- AI-powered algorithms process sensor data to assess threat levels
- Machine learning models analyze historical patterns and predict potential disasters
- Risk assessment for different types of disasters (earthquakes, floods, fires)

### 🔄 Automated Response
- Instant alerts to emergency services, authorities, and affected communities
- Resource coordination system for rapid deployment
- Structured response plans for different disaster scenarios

### 👥 Community Engagement
- User-friendly interface for citizens to report incidents and emergencies
- Real-time updates and emergency information accessible to the community
- Collaborative network enhancing overall disaster response effectiveness

## Tech Stack

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: React Router Dom
- **Styling**: Tailwind CSS
- **Build Tool**: Vite
- **Maps**: Leaflet with React-Leaflet
- **Data Visualization**: Chart.js with React-Chartjs-2
- **Icons**: Lucide React
- **Notifications**: React Hot Toast

### Backend
- **Database**: Supabase
- **Authentication**: Supabase Auth
- **Storage**: Supabase Storage
- **IoT Integration**: ThingSpeak API

### Hardware
- **Microcontroller**: ESP32
- **Sensors**: 
  - Seismic activity sensors
  - Water level sensors
  - Temperature and humidity sensors
- **Communication**: Serial communication via USB

## Architecture

Haven employs a modern web architecture with real-time capabilities:

1. **IoT Sensor Layer**: Network of ESP32 devices with specialized sensors deployed across areas
2. **Data Processing Layer**: Serial server handling sensor data and AI models for prediction
3. **Application Layer**: React frontend displaying real-time insights and alerts
4. **Storage Layer**: Supabase for data persistence and authentication
5. **Communication Layer**: Real-time alerts via web sockets and notification system
6. **IoT Data Layer**: ThingSpeak API integration for sensor data collection and monitoring

## Getting Started

### Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Arduino IDE (for ESP32 programming)
- ESP32 development board with sensors (for hardware integration)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yuv1kun/Hav3n.git
   cd Haven
   ```

2. **Install dependencies**
   ```bash
   npm install
   # or
   yarn
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   Update the environment variables with your Supabase credentials.

4. **Start the development server**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. **Start the serial server** (for hardware integration)
   ```bash
   npm run serial-server
   # or
   yarn serial-server
   ```

6. **Configure ThingSpeak integration**
   Update the ThingSpeak API configuration in `/src/thingspeak-api.js` with your channel ID and API keys.

## Hardware Integration

The Haven platform integrates with ESP32 microcontrollers for real-time disaster monitoring:

### ESP32 Setup
1. Open Arduino IDE
2. Install the ESP32 board package
3. Connect your ESP32 to your computer
4. Open `/arduino/disaster_management_esp32.ino`
5. Install the required libraries through the Arduino Library Manager
6. Upload the sketch to your ESP32
7. Connect the sensors according to the wiring diagram in `/arduino/README.md`

### Sensor Configuration
The ESP32 code includes support for:
- Seismic activity sensors for earthquake detection
- Water level sensors for flood monitoring
- Temperature and humidity sensors for fire risk assessment

## Contributing

We welcome contributions to the Haven project! Please feel free to submit issues and pull requests.

### Setting up your GitHub contributions

1. **Fork the repository**
   Fork the main repository at https://github.com/yuv1kun/Hav3n.git

2. **Clone your fork**
   ```bash
   git clone https://github.com/YOUR_USERNAME/Hav3n.git
   ```

3. **Add the upstream remote**
   ```bash
   git remote add upstream https://github.com/yuv1kun/Hav3n.git
   ```

4. **Create a branch for your feature**
   ```bash
   git checkout -b feature/your-feature-name
   ```

5. **Commit and push your changes**
   ```bash
   git add .
   git commit -m "Add feature description"
   git push origin feature/your-feature-name
   ```

6. **Create a pull request**
   Go to your fork on GitHub and click the "New pull request" button

## Authors

- **Yuvraj Kumar** - Final Year student of Computer Science and Engineering (Cyber Security) at RV College of Engineering.
- **Varun Agarwal** - Final Year student of Computer Science and Engineering (Cyber Security) at RV College of Engineering.

## License

This project is licensed under the MIT License - see the LICENSE file for details.
