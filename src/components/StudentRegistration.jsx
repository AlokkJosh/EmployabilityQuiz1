import React, { useState } from 'react';
import {
  User,
  Hash,
  GraduationCap,
  Building2,
  ArrowLeft,
  Play,
  AlertCircle,
  Trophy,
  RefreshCw,
} from 'lucide-react';
import { ENGINEERING_BRANCHES } from '../data/questions.js';
import { isEnrollmentSubmitted } from '../utils/storage.js';

export default function StudentRegistration({
  onBack,
  onSubmit,
  onViewLeaderboard,
  initialValues = null,
}) {
  const [form, setForm] = useState({
    name: initialValues?.name || '',
    enrollmentNo: initialValues?.enrollmentNo || '',
    branch: initialValues?.branch || '',
    college: initialValues?.college || '',
  });
  const [errors, setErrors] = useState({});
  const [duplicateFound, setDuplicateFound] = useState(false);

  const validate = () => {
    const next = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      next.name = 'Please enter your full name (at least 2 characters).';
    }
    const enrollClean = form.enrollmentNo.trim();
    if (!enrollClean || enrollClean.length < 3) {
      next.enrollmentNo = 'Please enter a valid enrollment number.';
    } else if (!/^[A-Za-z0-9\-_/ ]+$/.test(enrollClean)) {
      next.enrollmentNo = 'Use only letters, numbers, hyphens, underscores, or slashes.';
    }
    if (!form.branch) {
      next.branch = 'Please select your engineering branch.';
    }
    if (!form.college.trim() || form.college.trim().length < 3) {
      next.college = 'Please enter your college or university name.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (field === 'enrollmentNo') {
      setDuplicateFound(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    const alreadySubmitted = isEnrollmentSubmitted(form.enrollmentNo);
    if (alreadySubmitted) {
      setDuplicateFound(true);
      return;
    }

    onSubmit({
      name: form.name.trim(),
      enrollmentNo: form.enrollmentNo.trim().toUpperCase(),
      branch: form.branch,
      college: form.college.trim(),
      isUnrankedReplay: false,
    });
  };

  const handleUnrankedReplay = () => {
    if (!validate()) return;
    onSubmit({
      name: form.name.trim(),
      enrollmentNo: form.enrollmentNo.trim().toUpperCase(),
      branch: form.branch,
      college: form.college.trim(),
      isUnrankedReplay: true,
    });
  };

  return (
    <div className="form-card glass-card anim-pop">
      <button type="button" className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: 16 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div className="section-header">
        <h2>Student Registration</h2>
        <p>Enter your details to lock your spot on the leaderboard. All fields are mandatory.</p>
      </div>

      {duplicateFound && (
        <div className="alert alert-warning" style={{ flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', gap: 9, alignItems: 'flex-start' }}>
            <AlertCircle size={19} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Duplicate Submission Blocked:</strong> Enrollment Number{' '}
              <code>{form.enrollmentNo.trim().toUpperCase()}</code> has already completed this
              challenge. Each student is allowed one official scored submission per competition.
            </div>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <button type="button" className="btn btn-gold btn-sm" onClick={onViewLeaderboard}>
              <Trophy size={15} /> View Leaderboard
            </button>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleUnrankedReplay}>
              <RefreshCw size={15} /> Practice Again (Unranked)
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid" noValidate>
        <div className="field">
          <label htmlFor="student-name">
            <User size={15} color="#c4b5fd" /> Student Name <span className="req">*</span>
          </label>
          <input
            id="student-name"
            type="text"
            className={`input ${errors.name ? 'has-error' : ''}`}
            placeholder="e.g., Priya Kulkarni"
            value={form.name}
            onChange={(e) => handleChange('name', e.target.value)}
            autoComplete="name"
            maxLength={80}
          />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>

        <div className="field">
          <label htmlFor="student-enrollment">
            <Hash size={15} color="#38bdf8" /> Enrollment Number <span className="req">*</span>
          </label>
          <input
            id="student-enrollment"
            type="text"
            className={`input ${errors.enrollmentNo ? 'has-error' : ''}`}
            placeholder="e.g., EN2022CS1045"
            value={form.enrollmentNo}
            onChange={(e) => handleChange('enrollmentNo', e.target.value.toUpperCase())}
            maxLength={40}
          />
          {errors.enrollmentNo && <span className="field-error">{errors.enrollmentNo}</span>}
        </div>

        <div className="field">
          <label htmlFor="student-branch">
            <GraduationCap size={15} color="#4ade80" /> Engineering Branch <span className="req">*</span>
          </label>
          <select
            id="student-branch"
            className={`select ${errors.branch ? 'has-error' : ''}`}
            value={form.branch}
            onChange={(e) => handleChange('branch', e.target.value)}
          >
            <option value="">-- Select Engineering Branch --</option>
            {ENGINEERING_BRANCHES.map((branch) => (
              <option key={branch} value={branch}>
                {branch}
              </option>
            ))}
          </select>
          {errors.branch && <span className="field-error">{errors.branch}</span>}
        </div>

        <div className="field">
          <label htmlFor="student-college">
            <Building2 size={15} color="#facc15" /> College / University Name <span className="req">*</span>
          </label>
          <input
            id="student-college"
            type="text"
            className={`input ${errors.college ? 'has-error' : ''}`}
            placeholder="e.g., Pune Institute of Engineering & Technology"
            value={form.college}
            onChange={(e) => handleChange('college', e.target.value)}
            maxLength={120}
          />
          {errors.college && <span className="field-error">{errors.college}</span>}
        </div>

        <button type="submit" className="btn btn-primary btn-lg" style={{ marginTop: 8, width: '100%' }}>
          <Play size={20} fill="currentColor" />
          Begin 10-Question Challenge
        </button>
      </form>
    </div>
  );
}
