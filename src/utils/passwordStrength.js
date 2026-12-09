export function evaluatePasswordStrength(password = '') {
  const checks = {
    length: password.length >= 8,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;

  let label = 'Too short';
  let color = 'bg-slate-200';
  let textColor = 'text-[#637b97]';

  if (password.length > 0) {
    if (score <= 1) {
      label = 'Weak';
      color = 'bg-red-500';
      textColor = 'text-red-600';
    } else if (score === 2) {
      label = 'Fair';
      color = 'bg-amber-500';
      textColor = 'text-amber-600';
    } else if (score === 3) {
      label = 'Good';
      color = 'bg-[#00a3b3]';
      textColor = 'text-[#008a99]';
    } else {
      label = 'Strong';
      color = 'bg-emerald-500';
      textColor = 'text-emerald-600';
    }
  }

  return { checks, score, label, color, textColor };
}
