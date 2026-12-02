import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, User, Mail, Save, CheckCircle2, Sparkles, Trophy, Flame, Shield, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useDialogDismiss } from '../hooks/useDialogDismiss';
import { storage } from '../lib/firebase';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { defaultAvatar } from '../lib/avatar';
export const UserProfileModal = ({ isOpen, onClose }) => {
  const { user, updateUserData } = useAuth();
  const { lang, isRTL } = useLanguage();

  const [name, setName] = useState('');
  const [photoURL, setPhotoURL] = useState('');
  const [previewURL, setPreviewURL] = useState('');
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const fileInputRef = React.useRef(null);
  const dialogRef = React.useRef(null);
  const nameInputRef = React.useRef(null);

  useEffect(() => {
    if (user && isOpen) {
      setName(user.name || '');
      setPhotoURL(user.photoURL || '');
      setPreviewURL('');
      setUploadProgress(0);
      setSuccessMsg('');
      setErrorMsg('');
    }
  }, [user?.uid, isOpen]);
  useDialogDismiss(isOpen, onClose);

  // Real dialog behaviour: focus moves in on open, Tab stays inside, and focus goes back
  // to whatever opened it on close. (QA 2026-11-29 F2)
  useEffect(() => {
    if (!isOpen) return undefined;
    const opener = document.activeElement;
    const focusTimer = setTimeout(() => (nameInputRef.current || dialogRef.current)?.focus(), 0);
    const trapTab = (e) => {
      if (e.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll(
        'button:not([disabled]), input:not([disabled]):not([type="file"]), select, textarea, a[href], [tabindex]:not([tabindex="-1"])'
      )].filter(el => el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', trapTab);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', trapTab);
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
    if (!allowedTypes.has(file.type)) {
      setErrorMsg(isRTL ? 'يرجى اختيار ملف صورة صحيح' : 'Please select a valid image file');
      return;
    }

    if (file.size > 2 * 1024 * 1024) { // 2MB limit
      setErrorMsg(isRTL ? 'حجم الصورة يجب أن لا يتجاوز 2MB' : 'Image size must not exceed 2MB');
      return;
    }

    let localPreview = '';
    let uploadedRef = null;
    try {
      setIsUploading(true);
      setErrorMsg('');
      setSuccessMsg('');
      localPreview = URL.createObjectURL(file);
      setPreviewURL(localPreview);
      setUploadProgress(1); // Start progress
      
      const fileExt = (file.name.split('.').pop() || 'img').replace(/[^a-z0-9]/gi, '').toLowerCase();
      const fileName = `avatars/${user.uid}/${Date.now()}.${fileExt}`;
      const storageRef = ref(storage, fileName);
      uploadedRef = storageRef;
      
      setUploadProgress(25);
      const uploaded = await uploadBytes(storageRef, file, { contentType: file.type });
      setUploadProgress(90);
      const downloadURL = await getDownloadURL(uploaded.ref);
      const saved = await updateUserData({ photoURL: downloadURL });
      if (!saved?.success) throw new Error(saved?.message || 'تعذر حفظ رابط الصورة');
      setPhotoURL(downloadURL);
      setPreviewURL('');
      URL.revokeObjectURL(localPreview);
      setUploadProgress(0);
      setSuccessMsg(isRTL ? 'تم رفع الصورة وحفظها في الملف الشخصي' : 'Photo uploaded and saved to your profile');
    } catch (err) {
      console.error(err);
      if (uploadedRef) await deleteObject(uploadedRef).catch(() => {});
      if (localPreview) URL.revokeObjectURL(localPreview);
      setPhotoURL(user?.photoURL || '');
      setPreviewURL('');
      const code = err?.code ? ` (${err.code})` : '';
      setErrorMsg((isRTL ? 'فشل رفع الصورة أو حفظها؛ بقيت الصورة السابقة' : 'Upload or profile save failed; the previous photo was kept') + code);
      setUploadProgress(0);
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg(isRTL ? 'يرجى إدخال اسم صحيح' : 'Please enter a valid name');
      return;
    }

    setIsSaving(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const updatedName = name.trim();
      const updatedPhoto = photoURL || user?.photoURL;

      // 1. Update AuthContext & localStorage
      const saved = await updateUserData({
        name: updatedName,
        photoURL: updatedPhoto
      });
      if (!saved?.success) throw new Error(saved?.message || 'تعذر حفظ الملف الشخصي');

      setSuccessMsg(isRTL ? 'تم حفظ وتحديث الاسم والملف الشخصي بنجاح! ✨' : 'Profile updated successfully! ✨');
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Error saving profile:', err);
      setErrorMsg(isRTL ? 'تعذر حفظ التعديلات، يرجى المحاولة مرة أخرى' : 'Failed to save changes, please try again');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.65)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <motion.div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-dialog-title"
          tabIndex={-1}
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.2 }}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: '24px',
            border: '1px solid var(--glass-border)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
            width: '100%',
            maxWidth: '520px',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '28px',
            position: 'relative'
          }}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label={isRTL ? 'إغلاق' : 'Close'}
            style={{
              position: 'absolute',
              top: '16px',
              left: isRTL ? '20px' : 'auto',
              right: isRTL ? 'auto' : '20px',
              background: 'var(--bg-color)',
              border: '1px solid var(--glass-border)',
              borderRadius: '50%',
              width: '44px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: 'var(--text-secondary)'
            }}
          >
            <X size={18} aria-hidden="true" />
          </button>

          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '22px' }}>
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '14px',
              background: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 12px'
            }}>
              <User size={26} />
            </div>
            <h2 id="profile-dialog-title" style={{ fontSize: '22px', fontWeight: 'bold', margin: '0 0 4px 0', color: 'var(--text-primary)' }}>
              {isRTL ? 'الملف الشخصي وتعديل الاسم' : 'User Profile & Display Name'}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: 0 }}>
              {isRTL ? 'خصص اسمك وصورتك الرمزية في رحلة حفظ القرآن' : 'Customize your name and avatar for your Quran journey'}
            </p>
          </div>

          {/* Feedback messages */}
          {successMsg && (
            <div role="status" data-testid="profile-success" style={{
              padding: '12px 16px',
              borderRadius: '12px',
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              color: '#10B981',
              fontSize: '14px',
              fontWeight: 'bold',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              marginBottom: '18px'
            }}>
              <CheckCircle2 size={18} /> {successMsg}
            </div>
          )}

          {errorMsg && (
            <div role="alert" data-testid="profile-error" style={{
              padding: '12px 16px',
              borderRadius: '12px',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.3)',
              color: '#EF4444',
              fontSize: '14px',
              fontWeight: 'bold',
              textAlign: 'center',
              marginBottom: '18px'
            }}>
              {errorMsg}
            </div>
          )}

          {/* Profile Overview Card */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
            padding: '18px',
            borderRadius: '18px',
            background: 'var(--bg-color)',
            border: '1px solid var(--glass-border)',
            marginBottom: '20px'
          }}>
            <div style={{ position: 'relative' }}>
              <img
                data-testid="profile-photo-preview"
                src={previewURL || photoURL || defaultAvatar(name || user?.name)}
                alt="Avatar"
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  border: '3px solid var(--primary)',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.25)',
                  backgroundColor: 'var(--bg-surface)',
                  objectFit: 'cover'
                }}
              />
              <button
                type="button"
                disabled={isUploading || isSaving}
                aria-busy={isUploading}
                onClick={() => fileInputRef.current?.click()}
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 0,
                  width: '30px',
                  height: '30px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary-strong)',
                  color: 'white',
                  border: '2px solid var(--bg-surface)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: isUploading ? 'wait' : 'pointer',
                  opacity: isUploading ? 0.65 : 1
                }}
                title={isRTL ? 'تغيير الصورة الشخصية' : 'Change Avatar'}
              >
                <Camera size={14} />
              </button>
              <input 
                type="file" 
                aria-label={isRTL ? 'اختيار صورة شخصية' : 'Choose profile photo'}
                ref={fileInputRef} 
                onChange={handleImageChange} 
                accept="image/png,image/jpeg,image/webp,image/gif"
                style={{ display: 'none' }} 
              />
            </div>

            {isUploading && (
              <div style={{ width: '100%', marginTop: '8px' }}>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', textAlign: 'center', marginBottom: '4px' }}>
                  {isRTL ? `جاري الرفع... ${Math.round(uploadProgress)}%` : `Uploading... ${Math.round(uploadProgress)}%`}
                </div>
                <div style={{ width: '100%', height: '4px', background: 'var(--glass-border)', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ width: `${uploadProgress}%`, height: '100%', background: 'var(--primary)', transition: 'width 0.2s' }}></div>
                </div>
              </div>
            )}
          </div>

          {/* Form */}
          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Display Name Input */}
            <div>
              <label htmlFor="profile-name-input" style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '8px' }}>
                {isRTL ? 'اسم العرض في المنصة (الاسم الشخصي):' : 'Display Name in Platform:'}
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  right: isRTL ? '14px' : 'auto',
                  left: isRTL ? 'auto' : '14px',
                  color: 'var(--text-secondary)'
                }}>
                  <User size={18} />
                </div>
                <input
                  id="profile-name-input"
                  ref={nameInputRef}
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isRTL ? 'اكتب اسمك المفضل (مثال: تقى عمر)' : 'e.g. Tuaa Omar'}
                  style={{
                    width: '100%',
                    padding: isRTL ? '12px 42px 12px 14px' : '12px 14px 12px 42px',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    backgroundColor: 'var(--bg-color)',
                    color: 'var(--text-primary)',
                    fontSize: '15px',
                    outline: 'none',
                    fontWeight: 500
                  }}
                  onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                  onBlur={(e) => e.target.style.borderColor = 'var(--glass-border)'}
                />
              </div>
              <span style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px', display: 'block' }}>
                {isRTL ? '💡 سيظهر هذا الاسم في رسائل الترحيب، لوحة الشرف، والشهادات.' : '💡 This name appears in greetings, badges, and certificates.'}
              </span>
            </div>

            {/* Email (Read Only) */}
            <div>
              <label htmlFor="profile-email-input" style={{ display: 'block', fontSize: '13px', fontWeight: 'bold', color: 'var(--text-primary)', marginBottom: '8px' }}>
                {isRTL ? 'البريد الإلكتروني الموثق:' : 'Verified Email Address:'}
              </label>
              <div style={{ position: 'relative' }}>
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  right: isRTL ? '14px' : 'auto',
                  left: isRTL ? 'auto' : '14px',
                  color: 'var(--text-secondary)'
                }}>
                  <Mail size={18} />
                </div>
                <input
                  id="profile-email-input"
                  type="email"
                  disabled
                  value={user?.email || ''}
                  style={{
                    width: '100%',
                    padding: isRTL ? '12px 42px 12px 14px' : '12px 14px 12px 42px',
                    borderRadius: '12px',
                    border: '1px solid var(--glass-border)',
                    backgroundColor: 'rgba(0,0,0,0.03)',
                    color: 'var(--text-secondary)',
                    fontSize: '14px',
                    cursor: 'not-allowed',
                    direction: 'ltr',
                    textAlign: isRTL ? 'right' : 'left'
                  }}
                />
              </div>
            </div>

            {/* Account Stats Preview */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '10px',
              padding: '12px',
              borderRadius: '14px',
              background: 'var(--bg-color)',
              border: '1px solid var(--glass-border)',
              textAlign: 'center'
            }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{isRTL ? 'المستوى' : 'Level'}</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: 'var(--primary)' }}>⭐ {user?.level || 1}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{isRTL ? 'صحبة القرآن' : 'Quran Companion'}</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#F59E0B' }}>🔥 {user?.streak ?? 0} {isRTL ? 'يوم' : 'd'}</div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>{isRTL ? 'الحصون' : 'Fortresses'}</div>
                <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#3B82F6' }}>🛡️ 5</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '12px', marginTop: '10px' }}>
              <button
                type="submit"
                disabled={isSaving || isUploading}
                style={{
                  flex: 1,
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--primary-strong)',
                  color: 'white',
                  border: 'none',
                  fontSize: '15px',
                  fontWeight: 'bold',
                  cursor: (isSaving || isUploading) ? 'wait' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)'
                }}
              >
                <Save size={18} />
                {isUploading ? (isRTL ? 'جاري رفع الصورة...' : 'Uploading photo...') : isSaving ? (isRTL ? 'جاري الحفظ...' : 'Saving...') : (isRTL ? 'حفظ التعديلات' : 'Save Changes')}
              </button>

              <button
                type="button"
                onClick={onClose}
                style={{
                  padding: '14px 20px',
                  borderRadius: '12px',
                  backgroundColor: 'transparent',
                  color: 'var(--text-secondary)',
                  border: '1px solid var(--glass-border)',
                  fontSize: '15px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                {isRTL ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
export default UserProfileModal;
