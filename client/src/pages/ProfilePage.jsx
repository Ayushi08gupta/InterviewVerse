import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { motion } from 'framer-motion';
import { useAuth } from '../hooks/useAuth';
import { userAPI } from "../services/api.js";
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { toast } from '../components/ui/Toast';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [nameLoading, setNameLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);

  const nameForm = useForm({ defaultValues: { name: user?.name } });
  const pwForm = useForm();

  const updateName = async (data) => {
    setNameLoading(true);
    try {
      const res = await userAPI.updateProfile({ name: data.name });
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch {
      toast.error('Update failed.');
    } finally {
      setNameLoading(false);
    }
  };

  const changePassword = async (data) => {
    if (data.newPassword !== data.confirmPassword) { toast.error('Passwords do not match.'); return; }
    setPwLoading(true);
    try {
      await userAPI.changePassword({ currentPassword: data.currentPassword, newPassword: data.newPassword });
      toast.success('Password changed!');
      pwForm.reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password change failed.');
    } finally {
      setPwLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Profile Settings</h1>
        <p className="text-gray-400 mt-1">Manage your account settings and security</p>
      </div>

      {/* Profile Overview */}
      <Card>
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-primary-500/30 flex items-center justify-center text-2xl font-black text-primary-400">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user?.name}</h2>
            <p className="text-gray-400">{user?.email}</p>
            <Badge type={user?.role} className="mt-2">{user?.role}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-white/10">
          <div className="text-center">
            <p className="text-2xl font-black text-white">{user?.interviewCount || 0}</p>
            <p className="text-sm text-gray-400">Interviews</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-black text-white">{Math.round(user?.averageScore) || 0}</p>
            <p className="text-sm text-gray-400">Avg Score</p>
          </div>
        </div>
      </Card>

      {/* Update Name */}
      <Card>
        <h3 className="font-bold text-white mb-4">Update Profile</h3>
        <form onSubmit={nameForm.handleSubmit(updateName)} className="space-y-4">
          <Input
            label="Full Name"
            error={nameForm.formState.errors.name?.message}
            {...nameForm.register('name', { required: 'Name is required', minLength: { value: 2, message: 'Min 2 characters' } })}
          />
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Email Address</label>
            <input value={user?.email} disabled className="input-field opacity-50 cursor-not-allowed" />
            <p className="text-xs text-gray-500 mt-1">Email cannot be changed</p>
          </div>
          <Button type="submit" loading={nameLoading}>Save Changes</Button>
        </form>
      </Card>

      {/* Change Password */}
      <Card>
        <h3 className="font-bold text-white mb-4">Change Password</h3>
        <form onSubmit={pwForm.handleSubmit(changePassword)} className="space-y-4">
          <Input
            label="Current Password"
            type="password"
            placeholder="Enter current password"
            error={pwForm.formState.errors.currentPassword?.message}
            {...pwForm.register('currentPassword', { required: 'Current password required' })}
          />
          <Input
            label="New Password"
            type="password"
            placeholder="Min 8 characters"
            error={pwForm.formState.errors.newPassword?.message}
            {...pwForm.register('newPassword', { required: 'New password required', minLength: { value: 8, message: 'Min 8 characters' } })}
          />
          <Input
            label="Confirm New Password"
            type="password"
            placeholder="Repeat new password"
            error={pwForm.formState.errors.confirmPassword?.message}
            {...pwForm.register('confirmPassword', { required: 'Please confirm password' })}
          />
          <Button type="submit" loading={pwLoading} variant="outline">Update Password</Button>
        </form>
      </Card>
    </div>
  );
}
