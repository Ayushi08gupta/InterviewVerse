import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { authAPI } from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Toast, { toast } from '../components/ui/Toast';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authAPI.forgotPassword(email);
      setSent(true);
      toast.success('Reset link sent to your email!');
    } catch {
      toast.error('Failed to send reset email. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">{sent ? '📧' : '🔑'}</div>
          <h1 className="text-2xl font-bold text-white">{sent ? 'Check Your Email' : 'Forgot Password'}</h1>
          <p className="text-gray-400 mt-2">
            {sent ? `We sent a password reset link to ${email}` : 'Enter your email to receive a password reset link'}
          </p>
        </div>

        {!sent ? (
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input label="Email Address" type="email" placeholder="you@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
            <Button type="submit" loading={loading} className="w-full justify-center">Send Reset Link</Button>
          </form>
        ) : (
          <div className="text-center">
            <p className="text-sm text-gray-400 mb-4">Didn't receive the email? Check your spam folder or try again.</p>
            <button onClick={() => setSent(false)} className="text-primary-400 hover:text-primary-300 text-sm">Try again</button>
          </div>
        )}

        <p className="text-center text-gray-400 text-sm mt-6">
          <Link to="/login" className="text-primary-400 hover:text-primary-300">← Back to Login</Link>
        </p>
      </motion.div>
      <Toast />
    </div>
  );
}
