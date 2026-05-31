import { useState } from 'react';
import { Shield, Lock, Eye, EyeOff } from 'lucide-react';

interface LockScreenProps {
  onUnlock: () => void;
  pinHash: string;
  hashPin: (pin: string) => Promise<string>;
}

export default function LockScreen({ onUnlock, pinHash, hashPin }: LockScreenProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [showPin, setShowPin] = useState(false);

  const handleSubmit = async () => {
    if (!pin) return;
    const hashed = await hashPin(pin);
    if (hashed === pinHash) {
      onUnlock();
    } else {
      setError('Incorrect PIN');
      setPin('');
      setTimeout(() => setError(''), 2000);
    }
  };

  const handleKeypad = (num: string) => {
    if (pin.length < 8) {
      const newPin = pin + num;
      setPin(newPin);
      setError('');
    }
  };

  const handleDelete = () => {
    setPin(pin.slice(0, -1));
    setError('');
  };

  return (
    <div className="min-h-dvh bg-vault-bg flex flex-col items-center justify-center p-6 pt-[calc(1.5rem+var(--safe-area-top))]">
      <div className="animate-scale-in flex flex-col items-center w-full max-w-xs">
        <div className="w-20 h-20 rounded-full bg-vault-surface border-2 border-vault-primary flex items-center justify-center mb-6">
          <Shield className="w-10 h-10 text-vault-primary" />
        </div>
        
        <h1 className="text-2xl font-bold text-vault-text mb-2">MediaVault</h1>
        <p className="text-vault-muted text-sm mb-8">Enter PIN to unlock</p>

        {/* PIN dots */}
        <div className="flex gap-3 mb-4">
          {[0,1,2,3,4,5,6,7].map(i => (
            <div
              key={i}
              className={`w-3 h-3 rounded-full transition-all duration-200 ${
                i < pin.length 
                  ? 'bg-vault-primary scale-110' 
                  : 'bg-vault-surface border border-vault-border'
              } ${error && i < pin.length ? 'bg-vault-danger' : ''}`}
            />
          ))}
        </div>

        {error && (
          <p className="text-vault-danger text-sm mb-4 animate-fade-in">{error}</p>
        )}

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-3 w-full max-w-[260px] mt-4">
          {['1','2','3','4','5','6','7','8','9'].map(num => (
            <button
              key={num}
              onClick={() => handleKeypad(num)}
              className="h-16 rounded-2xl bg-vault-surface border border-vault-border text-vault-text text-xl font-semibold
                         active:bg-vault-primary active:border-vault-primary transition-all duration-100"
            >
              {num}
            </button>
          ))}
          <button
            onClick={() => setShowPin(!showPin)}
            className="h-16 rounded-2xl bg-vault-surface border border-vault-border text-vault-muted flex items-center justify-center
                       active:bg-vault-border transition-all duration-100"
          >
            {showPin ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
          <button
            onClick={() => handleKeypad('0')}
            className="h-16 rounded-2xl bg-vault-surface border border-vault-border text-vault-text text-xl font-semibold
                       active:bg-vault-primary active:border-vault-primary transition-all duration-100"
          >
            0
          </button>
          <button
            onClick={handleDelete}
            className="h-16 rounded-2xl bg-vault-surface border border-vault-border text-vault-muted text-sm font-medium flex items-center justify-center
                       active:bg-vault-border transition-all duration-100"
          >
            DEL
          </button>
        </div>

        {showPin && pin && (
          <p className="text-vault-muted text-xs mt-3 font-mono">{pin}</p>
        )}

        <button
          onClick={handleSubmit}
          disabled={pin.length < 4}
          className="mt-6 w-full max-w-[260px] py-3 rounded-xl bg-vault-primary text-white font-semibold
                     disabled:opacity-40 disabled:cursor-not-allowed
                     active:bg-vault-primary-hover transition-all duration-150 flex items-center justify-center gap-2"
        >
          <Lock className="w-4 h-4" />
          Unlock
        </button>
      </div>
    </div>
  );
}
