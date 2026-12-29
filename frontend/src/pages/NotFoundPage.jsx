import React from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';

export default function NotFoundPage() {
  return (
    <AuthLayout
      title="Room not found"
      subtitle="The page you’re looking for doesn’t exist inside HideOUT-connect."
    >
      <Link to="/" className="btn-primary w-full">
        Return home
      </Link>
    </AuthLayout>
  );
}
