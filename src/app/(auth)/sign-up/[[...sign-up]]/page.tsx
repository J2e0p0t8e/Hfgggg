import { SignUp } from '@clerk/nextjs';

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex flex-col items-center justify-center px-4">
      <div className="mb-8 flex flex-col items-center gap-3">
        <img
          src="/logo.jpeg"
          alt="MaTrust"
          className="w-16 h-16 rounded-2xl object-cover shadow-lg"
        />
        <h1 className="text-2xl font-bold text-white">MaTrust</h1>
        <p className="text-[#888888] text-sm text-center">
          Créez votre wallet Bitcoin Lightning gratuit
        </p>
      </div>

      <SignUp />
    </div>
  );
}
