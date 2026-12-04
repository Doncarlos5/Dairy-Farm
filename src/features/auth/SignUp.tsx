import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { Milk, ShieldCheck, Eye, EyeOff} from 'lucide-react'

export function SignUp() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    nationalId: '',
    phoneNumber: '',
    role: 'staff' as 'staff' | 'manager',
    managerCode: ''
  })
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      // 1. If they selected Manager, validate the code first
      if (formData.role === 'manager') {
        const { data: isValid, error: rpcError } = await supabase.rpc('validate_manager_code', {
          input_code: formData.managerCode
        })
        
        if (rpcError) throw new Error('Could not verify manager code.')
        if (!isValid) throw new Error('Invalid Manager Access Code. Please check with the farm owner.')
      }

      // 2. Create the Auth User (WITH the name in metadata!)
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password,
        options: {
          data: {
            full_name: formData.name // This fixes the blank name in Supabase Auth
          }
        }
      })

      if (authError) throw authError

      if (authData.user) {
        // 3. Generate the Worker Number
        const { data: workerNumData, error: workerNumError } = await supabase.rpc('generate_worker_number')
        if (workerNumError) throw workerNumError

        // 4. Create the Profile
        const { error: profileError } = await supabase.from('profiles').insert({
          id: authData.user.id,
          farm_id: '00000000-0000-0000-0000-000000000001', // Default farm
          name: formData.name,
          role: formData.role, // 'staff' or 'manager'
          national_id: formData.nationalId,
          phone_number: formData.phoneNumber,
          worker_number: workerNumData
        })

        if (profileError) throw profileError
      }

      navigate('/')
    } catch (err: any) {
      setError(err.message || 'Failed to create account')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#fdf6f0] p-4">
      <div className="w-full max-w-md space-y-8 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
            <Milk size={24} />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Create an account</h2>
          <p className="mt-1 text-sm text-slate-500">Join your farm's management system</p>
        </div>

        <form className="mt-8 space-y-4" onSubmit={handleSignUp}>
          {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{error}</div>}

          <label className="block text-sm font-medium text-slate-700">
            Full Name
            <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500" />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            National ID Number
            <input type="text" required value={formData.nationalId} onChange={(e) => setFormData({...formData, nationalId: e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500" />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Phone Number
            <input type="tel" required value={formData.phoneNumber} onChange={(e) => setFormData({...formData, phoneNumber: e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500" />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Email address
            <input type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500" />
          </label>

                    <label className="block text-sm font-medium text-slate-700">
            Password
            <div className="relative mt-1">
              <input 
                type={showPassword ? 'text' : 'password'} 
                required 
                value={formData.password} 
                onChange={(e) => setFormData({...formData, password: e.target.value})} 
                className="w-full rounded-xl border border-slate-300 px-3 py-2 pr-10 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500" 
              />
              <button 
                type="button" 
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </label>

          {/* ROLE SELECTION */}
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
            <label className="block text-sm font-medium text-slate-700 mb-2">
              I am joining as:
            </label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="radio" name="role" value="staff" checked={formData.role === 'staff'} onChange={() => setFormData({...formData, role: 'staff', managerCode: ''})} className="text-orange-600 focus:ring-orange-500" />
                Farm Staff
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="radio" name="role" value="manager" checked={formData.role === 'manager'} onChange={() => setFormData({...formData, role: 'manager'})} className="text-orange-600 focus:ring-orange-500" />
                Manager
              </label>
            </div>

            {/* CONDITIONAL MANAGER CODE INPUT */}
            {formData.role === 'manager' && (
              <div className="mt-4 pt-4 border-t border-slate-200 animate-in fade-in slide-in-from-top-2">
                <label className="block text-sm font-medium text-slate-700">
                  <span className="flex items-center gap-1 mb-1 text-orange-600"><ShieldCheck size={16}/> Manager Access Code</span>
                  <input type="text" required value={formData.managerCode} onChange={(e) => setFormData({...formData, managerCode: e.target.value})} placeholder="Enter code provided by Owner" className="w-full rounded-xl border border-orange-300 bg-white px-3 py-2 shadow-sm focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500" />
                </label>
              </div>
            )}
          </div>

          <button type="submit" disabled={loading} className="w-full rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50">
            {loading ? 'Creating account...' : 'Sign up'}
          </button>
        </form>
        
        <div className="text-center text-sm text-slate-500">
          Already have an account? <Link to="/login" className="font-semibold text-orange-600 hover:underline">Log in</Link>
        </div>
      </div>
    </div>
  )
}