import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { authAPI } from '../services/api';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Toast, { toast } from '../components/ui/Toast';

export default function ResetPasswordPage() {
  const [loading, setLoading] = useState(false);
  const { token } = useParams();
  const navigate = useNavigate();
  const { register, handleSubmit, watch, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await authAPI.resetPassword(token, data.password);
      toast.success('Password reset successful!');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed. Link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-400 flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card w-full max-w-md">
        <div className="text-center mb-8">
          <div className="text-5xl mb-4">🔒</div>
          <h1 className="text-2xl font-bold text-white">Reset Password</h1>
          <p className="text-gray-400 mt-2">Enter your new password below</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <Input
            label="New Password"
            type="password"
            placeholder="Min 8 characters"
            error={errors.password?.message}
            {...register('password', { required: 'Password required', minLength: { value: 8, message: 'Min 8 characters' } })}
          />
          <Input
            label="Confirm Password"
            type="password"
            placeholder="Repeat new password"
            error={errors.confirm?.message}
            {...register('confirm', { validate: v => v === watch('password') || 'Passwords do not match' })}
          />
          <Button type="submit" loading={loading} className="w-full justify-center">Reset Password</Button>
        </form>

        <p className="text-center text-gray-400 text-sm mt-6">
          <Link to="/login" className="text-primary-400 hover:text-primary-300">← Back to Login</Link>
        </p>
      </motion.div>
      <Toast />
    </div>
  );
}
