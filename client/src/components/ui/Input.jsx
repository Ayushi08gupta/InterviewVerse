import { forwardRef } from 'react';

const Input = forwardRef(({ label, error, icon, className = '', ...props }, ref) => (
  <div className="w-full">
    {label && <label className="block text-sm font-medium text-gray-300 mb-1.5">{label}</label>}
    <div className="relative">
      {icon && <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">{icon}</span>}
      <input
        ref={ref}
        className={`input-field ${icon ? 'pl-11' : ''} ${error ? 'border-red-500 focus:border-red-500 focus:ring-red-500/50' : ''} ${className}`}
        {...props}
      />
    </div>
    {error && <p className="mt-1.5 text-sm text-red-400">{error}</p>}
  </div>
));

Input.displayName = 'Input';
export default Input;
