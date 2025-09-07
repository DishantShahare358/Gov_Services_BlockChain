# Blockchain-Based Digital Government License & Registration System

A modern, secure, and user-friendly digital platform for government license and registration services built with React, TypeScript, and Supabase.

## 🚀 Features

- **User Authentication**: Secure login/registration with Supabase Auth
- **Service Catalog**: Browse and apply for various government services
- **Multi-step Application Forms**: Intuitive step-by-step application process
- **Document Upload**: Secure document submission with blockchain verification
- **Payment Integration**: Multiple payment gateway support
- **Application Tracking**: Real-time status tracking
- **Admin Dashboard**: Government official management interface
- **Blockchain Integration**: Secure document storage and verification
- **Responsive Design**: Works seamlessly on all devices

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **UI Components**: shadcn/ui + Tailwind CSS
- **Backend**: Supabase (PostgreSQL + Auth + Storage)
- **Authentication**: Supabase Auth
- **Database**: PostgreSQL with Row Level Security
- **Styling**: Tailwind CSS with custom design system
- **Icons**: Lucide React
- **Forms**: React Hook Form + Zod validation

## 📋 Prerequisites

- Node.js 18+ 
- npm or yarn
- Supabase account

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd "Blockchain-Based Digital Government License & Registration System"
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Set Up Supabase

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Get your project URL and anon key from Settings > API
3. Update the credentials in `src/integrations/supabase/client.ts`:
   ```typescript
   const SUPABASE_URL = "your-project-url"
   const SUPABASE_PUBLISHABLE_KEY = "your-anon-key"
   ```

### 4. Set Up Database

1. Go to your Supabase project SQL Editor
2. Copy and paste the entire contents of `supabase/schema.sql`
3. Click "Run" to create all tables, policies, and sample data

### 5. Configure Authentication

In your Supabase project:
1. Go to Authentication > URL Configuration
2. Add these redirect URLs:
   - `http://localhost:8080`
   - `http://localhost:8080/dashboard`
   - `http://localhost:8080/login`

### 6. Start Development Server
```bash
npm run dev
```

The application will be available at `http://localhost:8080`

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components
│   ├── Header.tsx      # Navigation header
│   ├── Footer.tsx      # Footer component
│   └── ...
├── pages/              # Application pages
│   ├── Index.tsx       # Landing page
│   ├── Login.tsx       # Authentication
│   ├── Services.tsx    # Service catalog
│   ├── ApplicationForm.tsx # Multi-step forms
│   └── ...
├── contexts/           # React contexts
│   └── AuthContext.tsx # Authentication context
├── hooks/              # Custom React hooks
├── integrations/       # External integrations
│   └── supabase/       # Supabase client and types
└── lib/                # Utility functions
```

## 🗄️ Database Schema

### Core Tables
- **users**: User profiles and roles
- **applications**: License/registration applications
- **documents**: Uploaded documents with IPFS hashes
- **approvals**: Application approval workflow
- **payments**: Payment transactions
- **audit_logs**: System audit trail
- **services**: Available government services

### Security Features
- Row Level Security (RLS) policies
- Role-based access control
- Encrypted document storage
- Blockchain transaction hashes

## 🎨 Design System

The application uses a professional government design system with:
- **Primary Colors**: Navy blue (#1e40af)
- **Secondary Colors**: Professional slate
- **Accent Colors**: Refined teal
- **Gradients**: Government-style gradients
- **Shadows**: Corporate elevation system
- **Typography**: Professional font hierarchy

## 🔐 Security Features

- **Authentication**: Supabase Auth with JWT tokens
- **Authorization**: Role-based access control
- **Data Protection**: Row Level Security policies
- **Document Security**: IPFS blockchain storage
- **Audit Trail**: Complete activity logging
- **Input Validation**: Client and server-side validation

## 🚀 Deployment

### Vercel (Recommended)
1. Connect your GitHub repository to Vercel
2. Set environment variables:
   - `VITE_SUPABASE_URL`: Your Supabase project URL
   - `VITE_SUPABASE_ANON_KEY`: Your Supabase anon key
3. Deploy

### Netlify
1. Connect your repository to Netlify
2. Set build command: `npm run build`
3. Set publish directory: `dist`
4. Add environment variables
5. Deploy

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Contact: support@digitalindia.gov.in

## 🔄 Updates

Stay updated with the latest features and security patches by regularly pulling from the main branch.

---

**Built with ❤️ for Digital India Initiative**
