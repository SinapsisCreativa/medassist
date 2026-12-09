'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import {
  Mail,
  Save,
  Eye,
  Loader2,
  Upload,
  Image as ImageIcon,
  RotateCcw,
  Code,
  Palette,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'

interface EmailTemplateData {
  id: string
  type: string
  subject: string
  bodyHtml: string
  logoUrl: string | null
  logoText: string | null
  headerColor: string
  accentColor: string
  active: boolean
}

interface TemplateFormState {
  subject: string
  bodyHtml: string
  logoUrl: string
  logoText: string
  headerColor: string
  accentColor: string
}

const AVAILABLE_PLACEHOLDERS: Array<{ token: string; label: string; example: string }> = [
  { token: '{{paciente}}', label: 'Nombre del paciente', example: 'Juan Pérez' },
  { token: '{{fecha}}', label: 'Fecha del turno', example: '2026-06-27' },
  { token: '{{hora}}', label: 'Hora del turno', example: '09:00' },
  { token: '{{profesional}}', label: 'Profesional asignado', example: 'Dr. Carlos Rodríguez (Cardiología)' },
]

export default function EmailTemplateEditor() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [previewing, setPreviewing] = useState(false)
  const [previewHtml, setPreviewHtml] = useState<string>('')
  const [isDefault, setIsDefault] = useState(true)
  const [form, setForm] = useState<TemplateFormState>({
    subject: 'Recordatorio de turno - MedAssist',
    bodyHtml: '',
    logoUrl: '',
    logoText: '🩺 MedAssist',
    headerColor: '#059669',
    accentColor: '#0d9488',
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const fetchTemplate = useCallback(async () => {
    try {
      const res = await fetch('/api/email-template?type=reminder')
      if (!res.ok) throw new Error('Error al cargar plantilla')
      const data = await res.json()
      const tpl: EmailTemplateData = data.template
      setForm({
        subject: tpl.subject,
        bodyHtml: tpl.bodyHtml,
        logoUrl: tpl.logoUrl || '',
        logoText: tpl.logoText || '🩺 MedAssist',
        headerColor: tpl.headerColor,
        accentColor: tpl.accentColor,
      })
      setIsDefault(data.isDefault)
    } catch (error) {
      console.error('Error fetching template:', error)
      toast.error('Error al cargar la plantilla de correo')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchTemplate()
  }, [fetchTemplate])

  async function handleSave() {
    if (!form.subject.trim()) {
      toast.error('El asunto es obligatorio')
      return
    }
    if (!form.bodyHtml.trim()) {
      toast.error('El cuerpo del correo es obligatorio')
      return
    }
    setSaving(true)
    try {
      const res = await fetch('/api/email-template', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'reminder',
          ...form,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Error al guardar')
      }
      toast.success('Plantilla guardada correctamente')
      setIsDefault(false)
      await fetchTemplate()
    } catch (error) {
      console.error('Error saving template:', error)
      toast.error(error instanceof Error ? error.message : 'Error al guardar la plantilla')
    } finally {
      setSaving(false)
    }
  }

  async function handlePreview() {
    setPreviewing(true)
    try {
      const res = await fetch('/api/email-template', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Error al generar vista previa')
      const data = await res.json()
      setPreviewHtml(data.html)
    } catch (error) {
      console.error('Error building preview:', error)
      toast.error('Error al generar la vista previa')
    } finally {
      setPreviewing(false)
    }
  }

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingLogo(true)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await fetch('/api/upload/logo', {
        method: 'POST',
        body: fd,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Error al subir logo')
      }
      const data = await res.json()
      setForm((f) => ({ ...f, logoUrl: data.url }))
      toast.success('Logo subido correctamente')
    } catch (error) {
      console.error('Error uploading logo:', error)
      toast.error(error instanceof Error ? error.message : 'Error al subir el logo')
    } finally {
      setUploadingLogo(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  function insertPlaceholder(token: string) {
    setForm((f) => ({ ...f, bodyHtml: f.bodyHtml + ' ' + token }))
    toast.info(`Placeholder ${token} insertado`)
  }

  function handleResetToDefault() {
    setForm({
      subject: 'Recordatorio de turno - MedAssist',
      bodyHtml: `<p>Estimado/a <strong>{{paciente}}</strong>,</p>
      <p>Le recordamos que tiene un turno programado para <strong>mañana</strong>:</p>
      <div class="appointment-details">
        <div class="detail-row">
          <span class="detail-label">📅 Fecha:</span>
          <span class="detail-value">{{fecha}}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">🕐 Hora:</span>
          <span class="detail-value">{{hora}}</span>
        </div>
        <div class="detail-row">
          <span class="detail-label">👨‍⚕️ Profesional:</span>
          <span class="detail-value">{{profesional}}</span>
        </div>
      </div>
      <p>⚠️ Por favor, llegue <strong>10 minutos antes</strong> de su turno.</p>
      <p>Si necesita cancelar o reprogramar, comuníquese con nuestra recepción.</p>
      <p>Atentamente,<br><strong>Centro Médico MedAssist</strong></p>`,
      logoUrl: '',
      logoText: '🩺 MedAssist',
      headerColor: '#059669',
      accentColor: '#0d9488',
    })
    toast.info('Valores por defecto restaurados (debe guardar para aplicar)')
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-purple-100 p-2 dark:bg-purple-950">
              <Mail className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <CardTitle>Plantilla de Correo de Recordatorio</CardTitle>
              <CardDescription>
                Personalice el asunto, cuerpo, logo y colores de los emails de recordatorio
                {!isDefault && (
                  <Badge variant="default" className="ml-2 text-[10px]">Personalizada</Badge>
                )}
                {isDefault && (
                  <Badge variant="outline" className="ml-2 text-[10px]">Por defecto</Badge>
                )}
              </CardDescription>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleResetToDefault}
            title="Restaurar valores por defecto"
          >
            <RotateCcw className="mr-2 h-4 w-4" />
            Restaurar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
            <span className="ml-2 text-sm text-muted-foreground">Cargando plantilla...</span>
          </div>
        ) : (
          <Tabs defaultValue="content" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-4">
              <TabsTrigger value="content">
                <Code className="mr-2 h-4 w-4" />
                Contenido
              </TabsTrigger>
              <TabsTrigger value="design">
                <Palette className="mr-2 h-4 w-4" />
                Diseño
              </TabsTrigger>
              <TabsTrigger value="preview">
                <Eye className="mr-2 h-4 w-4" />
                Vista Previa
              </TabsTrigger>
            </TabsList>

            {/* === TAB: Contenido === */}
            <TabsContent value="content" className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="tpl-subject">Asunto del correo *</Label>
                <Input
                  id="tpl-subject"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="Recordatorio de turno - MedAssist"
                />
              </div>

              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="tpl-body">Cuerpo del correo (HTML) *</Label>
                  <span className="text-xs text-muted-foreground">
                    Use los placeholders disponibles
                  </span>
                </div>

                {/* Panel de placeholders */}
                <div className="rounded-md border bg-muted/30 p-3">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Variables disponibles (clic para insertar):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {AVAILABLE_PLACEHOLDERS.map((ph) => (
                      <button
                        key={ph.token}
                        type="button"
                        onClick={() => insertPlaceholder(ph.token)}
                        className="inline-flex items-center gap-1.5 rounded-md border bg-background px-2 py-1 text-xs hover:bg-accent transition-colors"
                        title={`Ej: ${ph.example}`}
                      >
                        <code className="font-mono text-purple-600 dark:text-purple-400">
                          {ph.token}
                        </code>
                        <span className="text-muted-foreground">{ph.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  id="tpl-body"
                  value={form.bodyHtml}
                  onChange={(e) => setForm({ ...form, bodyHtml: e.target.value })}
                  rows={14}
                  className="font-mono text-xs"
                  placeholder="<p>Estimado/a {{paciente}}...</p>"
                />
                <p className="text-xs text-muted-foreground">
                  El cuerpo se inserta dentro de una plantilla con encabezado y pie de página
                  automáticos. Puede usar etiquetas HTML básicas (&lt;p&gt;, &lt;strong&gt;, &lt;div&gt;).
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Guardar Plantilla
                </Button>
                <Button
                  variant="outline"
                  onClick={handlePreview}
                  disabled={previewing}
                >
                  {previewing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Eye className="mr-2 h-4 w-4" />
                  )}
                  Generar Vista Previa
                </Button>
              </div>
            </TabsContent>

            {/* === TAB: Diseño === */}
            <TabsContent value="design" className="space-y-4">
              {/* Logo */}
              <div className="grid gap-3 rounded-md border p-4">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-purple-600" />
                  <h4 className="font-medium text-sm">Logo del encabezado</h4>
                </div>
                <p className="text-xs text-muted-foreground">
                  Suba una imagen desde su PC (PNG/JPG/SVG, máx 2MB) o use un texto/emoji como logo.
                  Si sube una imagen, el texto se ignora.
                </p>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                  {/* Preview actual */}
                  <div className="flex h-20 w-32 items-center justify-center rounded-md border bg-muted/30 overflow-hidden">
                    {form.logoUrl ? (
                      <img
                        src={form.logoUrl}
                        alt="Logo"
                        className="max-h-16 max-w-28 object-contain"
                      />
                    ) : (
                      <span className="text-2xl font-bold text-purple-600">
                        {form.logoText || '🩺'}
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadingLogo}
                      >
                        {uploadingLogo ? (
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="mr-2 h-4 w-4" />
                        )}
                        Subir imagen
                      </Button>
                      {form.logoUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setForm({ ...form, logoUrl: '' })}
                          className="text-destructive"
                        >
                          Quitar imagen
                        </Button>
                      )}
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/jpg,image/gif,image/webp,image/svg+xml"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                    </div>

                    <div className="grid gap-1.5">
                      <Label htmlFor="tpl-logo-text" className="text-xs">
                        Texto/emoji del logo (si no hay imagen)
                      </Label>
                      <Input
                        id="tpl-logo-text"
                        value={form.logoText}
                        onChange={(e) => setForm({ ...form, logoText: e.target.value })}
                        placeholder="🩺 MedAssist"
                        className="text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Colores */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="grid gap-2 rounded-md border p-4">
                  <Label htmlFor="tpl-header-color" className="text-sm font-medium">
                    Color del encabezado
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Color principal del header y textos destacados
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      id="tpl-header-color"
                      type="color"
                      value={form.headerColor}
                      onChange={(e) => setForm({ ...form, headerColor: e.target.value })}
                      className="h-10 w-16 rounded border cursor-pointer"
                    />
                    <Input
                      value={form.headerColor}
                      onChange={(e) => setForm({ ...form, headerColor: e.target.value })}
                      className="font-mono text-sm"
                    />
                  </div>
                </div>

                <div className="grid gap-2 rounded-md border p-4">
                  <Label htmlFor="tpl-accent-color" className="text-sm font-medium">
                    Color de acento
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Color del degradado y borde lateral de detalles
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      id="tpl-accent-color"
                      type="color"
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="h-10 w-16 rounded border cursor-pointer"
                    />
                    <Input
                      value={form.accentColor}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="font-mono text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Preview degradado */}
              <div className="rounded-md border p-3">
                <p className="text-xs font-medium text-muted-foreground mb-2">
                  Vista del degradado del encabezado:
                </p>
                <div
                  className="h-16 w-full rounded-md flex items-center justify-center text-white font-bold"
                  style={{
                    background: `linear-gradient(135deg, ${form.headerColor}, ${form.accentColor})`,
                  }}
                >
                  {form.logoUrl ? (
                    <img
                      src={form.logoUrl}
                      alt=""
                      className="max-h-12 max-w-48 object-contain"
                    />
                  ) : (
                    form.logoText || '🩺 MedAssist'
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  onClick={handleSave}
                  disabled={saving}
                  className="bg-purple-600 hover:bg-purple-700"
                >
                  {saving ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="mr-2 h-4 w-4" />
                  )}
                  Guardar Plantilla
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    const tab = document.querySelector('[data-state="inactive"][value="preview"]') as HTMLButtonElement | null
                    tab?.click()
                    handlePreview()
                  }}
                  disabled={previewing}
                >
                  {previewing ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Eye className="mr-2 h-4 w-4" />
                  )}
                  Ver Vista Previa
                </Button>
              </div>
            </TabsContent>

            {/* === TAB: Vista Previa === */}
            <TabsContent value="preview" className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  Vista previa con datos de ejemplo (Juan Pérez, 27/06/2026, 09:00)
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePreview}
                  disabled={previewing}
                >
                  {previewing ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                  Actualizar
                </Button>
              </div>
              {previewHtml ? (
                <div className="rounded-md border overflow-hidden">
                  <iframe
                    title="Vista previa del correo"
                    srcDoc={previewHtml}
                    className="w-full h-[500px] bg-white"
                    sandbox="allow-same-origin"
                  />
                </div>
              ) : (
                <div className="rounded-md border border-dashed p-12 text-center text-sm text-muted-foreground">
                  {previewing ? 'Generando vista previa...' : 'Haga clic en "Generar Vista Previa" para ver el resultado'}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </CardContent>
    </Card>
  )
}
