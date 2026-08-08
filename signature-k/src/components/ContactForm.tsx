'use client';

import React, { useState } from 'react';
import { Button } from './Button';
import { Input } from './Input';
import { submitEnquiry } from '@/lib/api/enquiries';

export function ContactForm() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess(false);

    const formData = new FormData(e.currentTarget);
    try {
      await submitEnquiry({
        name: formData.get('name') as string,
        email: formData.get('email') as string,
        message: (formData.get('message') as string) || 'Inquiry from Landing Page',
      });

      setSuccess(true);
      (e.target as HTMLFormElement).reset();
    } catch (err: unknown) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-[var(--space-md)] text-left bg-[var(--color-background)] p-8 rounded-2xl shadow-sm border border-[var(--color-border)] max-w-lg mx-auto">
      {error && <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">{error}</div>}
      {success && <div className="p-3 text-sm text-green-600 bg-green-50 border border-green-200 rounded-md">Thank you for your inquiry. We will get back to you soon.</div>}
      
      <Input label="Name" name="name" required placeholder="Jane Doe" />
      <Input label="Email" name="email" type="email" required placeholder="jane@example.com" />
      <Input label="Message" name="message" placeholder="How can we help you?" />
      
      <Button className="mt-4 w-full" disabled={loading}>
        {loading ? 'Sending...' : 'Send Inquiry'}
      </Button>
    </form>
  );
}
