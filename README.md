# ThinkSanglikar

**एक पाऊल समृद्ध सांगली च्या दिशेने!**

सांगलीचा इतिहास, पर्यटन स्थळे, व्यक्तीविशेष, मंदिरे आणि ताज्या बातम्यांचे मराठी पोर्टल.

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4
- **Build Tool:** Vite 8
- **Icons:** Lucide React

## Run Locally

**Prerequisites:** Node.js (v20+ recommended) and npm

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd ThinkSanglikar
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Configure environment variables:
   Copy `.env.example` to `.env.local` and fill in any required values:
   ```bash
   cp .env.example .env.local
   ```

4. Start the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
