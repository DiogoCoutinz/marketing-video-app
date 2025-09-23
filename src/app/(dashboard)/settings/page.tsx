// app/settings/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/shared/Button'
import { Checkbox } from '@/components/ui/checkbox'
import { createClient } from '@/lib/supabase/client'
import { changePassword, updateUserProfile } from '@/lib/auth-actions'

export default function SettingsPage() {
  const [profile, setProfile] = useState({
    firstName: '',
    lastName: '',
    email: '',
    bio: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [user, setUser] = useState<any>(null) // eslint-disable-line @typescript-eslint/no-explicit-any
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })
  const [changingPassword, setChangingPassword] = useState(false)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      const supabase = createClient()
      const { data: { user }, error } = await supabase.auth.getUser()
      
      if (error) {
        console.error('Error loading user:', error)
        return
      }

      if (user) {
        setUser(user)
        
        // Load profile data from profiles table
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single()

        if (profileError) {
          console.error('Error loading profile:', profileError)
          // Fallback to user metadata if profile doesn't exist
          setProfile({
            firstName: user.user_metadata?.first_name || '',
            lastName: user.user_metadata?.last_name || '',
            email: user.email || '',
            bio: user.user_metadata?.bio || ''
          })
        } else {
          setProfile({
            firstName: profileData.first_name || '',
            lastName: profileData.last_name || '',
            email: user.email || '',
            bio: profileData.bio || ''
          })
        }
      }
    } catch (error) {
      console.error('Error loading user data:', error)
    } finally {
      setLoading(false)
    }
  }

  const [] = useState({
    currentPlan: 'Pro',
    planPrice: '€29.99',
    billingCycle: 'monthly',
    nextBilling: '2024-01-15',
    paymentMethod: '**** **** **** 4242'
  })

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    pushNotifications: false,
    projectUpdates: true,
    marketingEmails: false
  })

  const handleProfileChange = (field: string, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }))
  }

  const saveProfile = async () => {
    if (!user) return

    setSaving(true)
    try {
      // Create FormData to use with the server action
      const formData = new FormData()
      formData.append('firstName', profile.firstName)
      formData.append('lastName', profile.lastName)
      
      await updateUserProfile(formData)
      
      alert('Perfil atualizado com sucesso!')
      await loadUserData() // Reload to get fresh data
    } catch (error) {
      console.error('Error saving profile:', error)
      alert('Erro ao salvar perfil: ' + (error instanceof Error ? error.message : 'Erro desconhecido'))
    } finally {
      setSaving(false)
    }
  }


  const handleNotificationChange = (field: string, value: boolean) => {
    setNotifications(prev => ({ ...prev, [field]: value }))
  }

  const handlePasswordChange = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      alert('As novas passwords não coincidem')
      return
    }

    if (passwordForm.newPassword.length < 6) {
      alert('A nova password deve ter pelo menos 6 caracteres')
      return
    }

    setChangingPassword(true)
    try {
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword)
      alert('Password alterada com sucesso!')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
    } catch (error) {
      alert('Erro ao alterar password: ' + (error as Error).message)
    } finally {
      setChangingPassword(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto flex items-center justify-center min-h-96">
        <div className="text-white text-lg">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">

      {/* Profile Settings */}
      <div className="mb-12">
        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-white">Definições do Perfil</h2>
          <Button 
            onClick={saveProfile}
            disabled={saving}
            className="bg-gradient-to-r from-purple-600 to-cyan-600"
          >
            {saving ? 'Salvando...' : 'Salvar Perfil'}
          </Button>
        </div>
        
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-300 mb-2">
                Primeiro Nome
              </label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={profile.firstName}
                onChange={(e) => handleProfileChange('firstName', e.target.value)}
                className="w-full px-4 py-3 border border-white/20 rounded-lg shadow-sm placeholder-gray-400 bg-white/10 backdrop-blur-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-300 mb-2">
                Último Nome
              </label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={profile.lastName}
                onChange={(e) => handleProfileChange('lastName', e.target.value)}
                className="w-full px-4 py-3 border border-white/20 rounded-lg shadow-sm placeholder-gray-400 bg-white/10 backdrop-blur-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              />
            </div>
          </div>
          
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-2">
              Email
            </label>
            <input
              type="email"
              id="email"
              name="email"
              value={profile.email}
              onChange={(e) => handleProfileChange('email', e.target.value)}
              className="w-full px-4 py-3 border border-white/20 rounded-lg shadow-sm placeholder-gray-400 bg-white/10 backdrop-blur-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
            />
          </div>
          
        </div>
      </div>


      {/* Notifications */}
      <div className="mb-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white">Notificações</h2>
        </div>
        
        <div className="space-y-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-white">Notificações por Email</h3>
              <p className="text-sm text-gray-300 mt-1">Receba atualizações importantes por email</p>
            </div>
            <Checkbox
              checked={notifications.emailNotifications}
              onChange={(checked) => handleNotificationChange('emailNotifications', checked)}
            />
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-white">Notificações Push</h3>
              <p className="text-sm text-gray-300 mt-1">Receba notificações no navegador</p>
            </div>
            <Checkbox
              checked={notifications.pushNotifications}
              onChange={(checked) => handleNotificationChange('pushNotifications', checked)}
            />
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-white">Atualizações de Projeto</h3>
              <p className="text-sm text-gray-300 mt-1">Seja notificado quando os projetos estiverem prontos</p>
            </div>
            <Checkbox
              checked={notifications.projectUpdates}
              onChange={(checked) => handleNotificationChange('projectUpdates', checked)}
            />
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-white">Emails de Marketing</h3>
              <p className="text-sm text-gray-300 mt-1">Receba dicas, novidades e ofertas especiais</p>
            </div>
            <Checkbox
              checked={notifications.marketingEmails}
              onChange={(checked) => handleNotificationChange('marketingEmails', checked)}
            />
          </div>
        </div>
      </div>

      {/* Privacy & Security */}
      <div className="mb-12">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-white">Privacidade e Segurança</h2>
        </div>
        
        <div className="space-y-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20">
            <div className="mb-4">
              <h3 className="text-base font-medium text-white">Alterar Palavra-passe</h3>
              <p className="text-sm text-gray-300 mt-1">Atualize a sua palavra-passe de acesso</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-2">
                  Palavra-passe atual
                </label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                  className="w-full px-4 py-3 border border-white/20 rounded-lg shadow-sm placeholder-gray-400 bg-white/10 backdrop-blur-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                  placeholder="Digite a palavra-passe atual"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Nova palavra-passe
                  </label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                    className="w-full px-4 py-3 border border-white/20 rounded-lg shadow-sm placeholder-gray-400 bg-white/10 backdrop-blur-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                    placeholder="Nova palavra-passe"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-2">
                    Confirmar nova palavra-passe
                  </label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    className="w-full px-4 py-3 border border-white/20 rounded-lg shadow-sm placeholder-gray-400 bg-white/10 backdrop-blur-sm text-white focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                    placeholder="Confirmar palavra-passe"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button 
                  onClick={handlePasswordChange}
                  disabled={changingPassword || !passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword}
                  variant="outline" 
                  size="sm"
                >
                  {changingPassword ? 'Alterando...' : 'Alterar Palavra-passe'}
                </Button>
              </div>
            </div>
          </div>
          
          <div className="bg-white/10 backdrop-blur-sm rounded-xl p-6 border border-white/20 flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-white">Descarregar Dados</h3>
              <p className="text-sm text-gray-300 mt-1">Faça download de todos os seus dados</p>
            </div>
            <Button variant="outline" size="sm">
              Download
            </Button>
          </div>
          
          <div className="bg-red-500/20 backdrop-blur-sm rounded-xl p-6 border border-red-400/40 flex items-center justify-between">
            <div>
              <h3 className="text-base font-medium text-white">Eliminar Conta</h3>
              <p className="text-sm text-gray-300 mt-1">Elimine permanentemente a sua conta e todos os dados</p>
            </div>
            <Button variant="outline" size="sm" className="border-red-400 text-red-400 hover:bg-red-500/20">
              Eliminar
            </Button>
          </div>
        </div>
      </div>

    </div>
  )
}
