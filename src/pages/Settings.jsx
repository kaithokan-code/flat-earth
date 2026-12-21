import { useEffect, useState } from 'react'
import { ImagePlus, KeyRound, Save } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useDocumentMeta } from '../hooks/useDocumentMeta'
import { updateProfile } from '../services/profiles'
import { uploadFile } from '../utils/upload'
import { Avatar } from '../components/ui/Avatar'

export function Settings() {
  const { user, profile, refreshProfile, updatePassword } = useAuth()
  const { notify } = useToast()
  useDocumentMeta({ title: 'Settings' })

  const [form, setForm] = useState({
    username: '',
    display_name: '',
    bio: '',
    website_url: '',
  })
  const [avatarUrl, setAvatarUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [pwBusy, setPwBusy] = useState(false)

  useEffect(() => {
    if (profile) {
      setForm({
        username: profile.username || '',
        display_name: profile.display_name || '',
        bio: profile.bio || '',
        website_url: profile.website_url || '',
      })
      setAvatarUrl(profile.avatar_url || '')
    }
  }, [profile])

  const handleAvatar = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const { url } = await uploadFile({
        bucket: 'avatars',
        userId: user.id,
        file,
        kind: 'avatar',
      })
      setAvatarUrl(url)
      notify('Avatar uploaded. Click Save Profile to apply.', 'success')
    } catch (err) {
      notify(err.message || 'Avatar upload failed.', 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    if (form.website_url && !/^https?:\/\//i.test(form.website_url.trim())) {
      notify('Website URL must start with http:// or https://', 'warn')
      return
    }
    setSaving(true)
    try {
      await updateProfile(user.id, { ...form, avatar_url: avatarUrl || null })
      await refreshProfile()
      notify('Profile updated.', 'success')
    } catch (err) {
      notify(err.message || 'Could not update profile.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    if (newPassword.length < 6) {
      notify('Password must be at least 6 characters.', 'warn')
      return
    }
    setPwBusy(true)
    try {
      await updatePassword(newPassword)
      setNewPassword('')
      notify('Password updated successfully.', 'success')
    } catch (err) {
      notify(err.message || 'Could not update password.', 'error')
    } finally {
      setPwBusy(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-10 space-y-8">
      <div className="border-b border-line pb-5">
        <span className="fe-badge fe-badge-cyan mb-2">ACCOUNT SETTINGS</span>
        <h1 className="font-display text-3xl font-bold text-white">
          Profile &amp; Security
        </h1>
      </div>

      <form onSubmit={handleSaveProfile} className="fe-card p-6 space-y-5">
        <div className="flex items-center gap-4">
          <Avatar user={{ ...profile, avatar_url: avatarUrl }} size={72} />
          <label className="fe-btn-ghost cursor-pointer">
            <ImagePlus className="w-4 h-4" />
            {uploading ? 'Uploading...' : 'Change avatar'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatar}
              disabled={uploading}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-username" className="fe-label">
              Username
            </label>
            <input
              id="set-username"
              type="text"
              required
              minLength={3}
              maxLength={32}
              className="fe-input"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="set-display" className="fe-label">
              Display Name
            </label>
            <input
              id="set-display"
              type="text"
              maxLength={60}
              className="fe-input"
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-bio" className="fe-label">
            Bio
          </label>
          <textarea
            id="set-bio"
            rows={3}
            maxLength={400}
            className="fe-input"
            placeholder="Tell readers what you write about..."
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>

        <div>
          <label htmlFor="set-web" className="fe-label">
            Website URL (optional)
          </label>
          <input
            id="set-web"
            type="url"
            className="fe-input"
            placeholder="https://example.com"
            value={form.website_url}
            onChange={(e) => setForm({ ...form, website_url: e.target.value })}
          />
        </div>

        <button type="submit" disabled={saving} className="fe-btn">
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>

      <form onSubmit={handlePasswordChange} className="fe-card p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-ac" /> Update Password
        </h2>
        <div>
          <label htmlFor="set-pw" className="fe-label">
            New Password
          </label>
          <input
            id="set-pw"
            type="password"
            minLength={6}
            className="fe-input"
            placeholder="At least 6 characters"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
        </div>
        <button type="submit" disabled={pwBusy || newPassword.length < 6} className="fe-btn-ghost">
          {pwBusy ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  )
}
