import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-toastify';
import { FiUser, FiLock, FiInfo } from 'react-icons/fi';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Settings = () => {
  const { user, updateUser } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [submitting, setSubmitting] = useState(false);

  const profileForm = useForm({ defaultValues: { fullname: user?.fullname || '' } });
  const passwordForm = useForm();

  const onProfileSubmit = async (data) => {
    setSubmitting(true);
    try {
      const res = await authAPI.updateProfile(data);
      updateUser(res.data.user);
      toast.success('Profile updated successfully');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Update failed');
    } finally {
      setSubmitting(false);
    }
  };

  const onPasswordSubmit = async (data) => {
    if (data.newPassword !== data.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setSubmitting(true);
    try {
      await authAPI.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
      });
      toast.success('Password changed successfully');
      passwordForm.reset();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Password change failed');
    } finally {
      setSubmitting(false);
    }
  };

  const tabs = [
    { id: 'profile', label: 'Update Profile', icon: FiUser },
    { id: 'password', label: 'Change Password', icon: FiLock },
    { id: 'system', label: 'System Info', icon: FiInfo },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account and system preferences</p>
      </div>

      <div className="flex flex-col lg:flex-row gap-6">
        <div className="lg:w-64 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 card">
          {activeTab === 'profile' && (
            <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4 max-w-md">
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white">Update Profile</h3>
              <div>
                <label className="block text-sm font-medium mb-1">Username</label>
                <input value={user?.username || ''} disabled className="input-field bg-gray-100 dark:bg-gray-700" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Full Name</label>
                <input
                  {...profileForm.register('fullname', { required: 'Required' })}
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Role</label>
                <input value={user?.role || ''} disabled className="input-field bg-gray-100 dark:bg-gray-700 capitalize" />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          )}

          {activeTab === 'password' && (
            <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4 max-w-md">
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white">Change Password</h3>
              <div>
                <label className="block text-sm font-medium mb-1">Current Password</label>
                <input
                  {...passwordForm.register('currentPassword', { required: 'Required' })}
                  type="password"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">New Password</label>
                <input
                  {...passwordForm.register('newPassword', { required: 'Required', minLength: { value: 6, message: 'Min 6 characters' } })}
                  type="password"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Confirm New Password</label>
                <input
                  {...passwordForm.register('confirmPassword', { required: 'Required' })}
                  type="password"
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Changing...' : 'Change Password'}
              </button>
            </form>
          )}

          {activeTab === 'system' && (
            <div className="space-y-4">
              <h3 className="font-semibold text-lg text-gray-900 dark:text-white">System Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: 'System Name', value: 'Sales Records Management System (SRMS)' },
                  { label: 'Company', value: 'DAP Enterprises Ltd' },
                  { label: 'Location', value: 'Kigali, Rwanda' },
                  { label: 'Version', value: '1.0.0' },
                  { label: 'Frontend', value: 'React + Vite + Tailwind CSS' },
                  { label: 'Backend', value: 'Node.js + Express.js' },
                  { label: 'Database', value: 'MySQL (SRMS)' },
                  { label: 'Authentication', value: 'Session-Based' },
                ].map((info) => (
                  <div key={info.label} className="p-4 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{info.label}</p>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">{info.value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
