'use client'

import { useEffect, useState, useCallback } from 'react'
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUp,
  ArrowDown,
  Loader2,
  AlertTriangle,
  Video,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

interface VideoData {
  id: string
  title: string
  url: string
  order: number
  active: boolean
  createdAt: string
  updatedAt: string
}

interface VideoFormData {
  title: string
  url: string
  order: number
  active: boolean
}

const emptyForm: VideoFormData = {
  title: '',
  url: '',
  order: 0,
  active: true,
}

export default function VideoManagement() {
  const [videos, setVideos] = useState<VideoData[]>([])
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [editingVideo, setEditingVideo] = useState<VideoData | null>(null)
  const [deletingVideo, setDeletingVideo] = useState<VideoData | null>(null)
  const [formData, setFormData] = useState<VideoFormData>(emptyForm)
  const [saving, setSaving] = useState(false)

  const fetchVideos = useCallback(async () => {
    try {
      const res = await fetch('/api/videos?active=all')
      if (!res.ok) throw new Error('Error al obtener videos')
      const data = await res.json()
      setVideos(data)
    } catch (error) {
      console.error('Error fetching videos:', error)
      toast.error('Error al cargar la lista de videos')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchVideos()
  }, [fetchVideos])

  function openNewVideoDialog() {
    setEditingVideo(null)
    setFormData({ ...emptyForm, order: videos.length })
    setDialogOpen(true)
  }

  function openEditDialog(video: VideoData) {
    setEditingVideo(video)
    setFormData({
      title: video.title,
      url: video.url,
      order: video.order,
      active: video.active,
    })
    setDialogOpen(true)
  }

  function openDeleteDialog(video: VideoData) {
    setDeletingVideo(video)
    setDeleteDialogOpen(true)
  }

  async function handleSave() {
    if (!formData.title || !formData.url) {
      toast.error('Complete el título y la URL')
      return
    }

    setSaving(true)
    try {
      if (editingVideo) {
        const res = await fetch('/api/videos', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingVideo.id,
            title: formData.title,
            url: formData.url,
            order: formData.order,
            active: formData.active,
          }),
        })
        if (!res.ok) {
          const errorData = await res.json()
          throw new Error(errorData.error || 'Error al actualizar video')
        }
        toast.success('Video actualizado correctamente')
      } else {
        const res = await fetch('/api/videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        })
        if (!res.ok) {
          const errorData = await res.json()
          throw new Error(errorData.error || 'Error al crear video')
        }
        toast.success('Video creado correctamente')
      }

      setDialogOpen(false)
      setFormData(emptyForm)
      setEditingVideo(null)
      await fetchVideos()
    } catch (error) {
      console.error('Error saving video:', error)
      toast.error(error instanceof Error ? error.message : 'Error al guardar video')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!deletingVideo) return
    setSaving(true)
    try {
      const res = await fetch(`/api/videos?id=${deletingVideo.id}`, {
        method: 'DELETE',
      })
      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Error al eliminar video')
      }
      toast.success('Video eliminado correctamente')
      setDeleteDialogOpen(false)
      setDeletingVideo(null)
      await fetchVideos()
    } catch (error) {
      console.error('Error deleting video:', error)
      toast.error(error instanceof Error ? error.message : 'Error al eliminar video')
    } finally {
      setSaving(false)
    }
  }

  async function handleMoveUp(video: VideoData) {
    const sortedVideos = [...videos].sort((a, b) => a.order - b.order)
    const currentIndex = sortedVideos.findIndex((v) => v.id === video.id)
    if (currentIndex <= 0) return

    const previousVideo = sortedVideos[currentIndex - 1]

    try {
      // Swap order values
      await Promise.all([
        fetch('/api/videos', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: video.id, order: previousVideo.order }),
        }),
        fetch('/api/videos', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: previousVideo.id, order: video.order }),
        }),
      ])
      toast.success('Orden actualizado')
      await fetchVideos()
    } catch {
      toast.error('Error al reordenar videos')
    }
  }

  async function handleMoveDown(video: VideoData) {
    const sortedVideos = [...videos].sort((a, b) => a.order - b.order)
    const currentIndex = sortedVideos.findIndex((v) => v.id === video.id)
    if (currentIndex >= sortedVideos.length - 1) return

    const nextVideo = sortedVideos[currentIndex + 1]

    try {
      await Promise.all([
        fetch('/api/videos', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: video.id, order: nextVideo.order }),
        }),
        fetch('/api/videos', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: nextVideo.id, order: video.order }),
        }),
      ])
      toast.success('Orden actualizado')
      await fetchVideos()
    } catch {
      toast.error('Error al reordenar videos')
    }
  }

  async function handleToggleActive(video: VideoData) {
    try {
      const res = await fetch('/api/videos', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: video.id, active: !video.active }),
      })
      if (!res.ok) throw new Error('Error al cambiar estado')
      toast.success(video.active ? 'Video desactivado' : 'Video activado')
      await fetchVideos()
    } catch {
      toast.error('Error al cambiar el estado del video')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        <span className="ml-3 text-muted-foreground">Cargando videos...</span>
      </div>
    )
  }

  const sortedVideos = [...videos].sort((a, b) => a.order - b.order)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Videos Sala de Espera</h2>
          <p className="text-muted-foreground">
            Administre la playlist de videos para la sala de espera
          </p>
        </div>
        <Button onClick={openNewVideoDialog} className="bg-emerald-600 hover:bg-emerald-700">
          <Plus className="mr-2 h-4 w-4" />
          Nuevo Video
        </Button>
      </div>

      {/* Videos Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[60px]">Orden</TableHead>
              <TableHead>Título</TableHead>
              <TableHead>URL</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedVideos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  <Video className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                  No hay videos configurados
                </TableCell>
              </TableRow>
            ) : (
              sortedVideos.map((video, index) => (
                <TableRow key={video.id}>
                  <TableCell>
                    <div className="flex items-center gap-1">
                      <span className="text-sm font-medium w-6 text-center">
                        {video.order}
                      </span>
                      <div className="flex flex-col">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0"
                          onClick={() => handleMoveUp(video)}
                          disabled={index === 0}
                        >
                          <ArrowUp className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0"
                          onClick={() => handleMoveDown(video)}
                          disabled={index === sortedVideos.length - 1}
                        >
                          <ArrowDown className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">{video.title}</TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground">
                    {video.url}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={video.active}
                        onCheckedChange={() => handleToggleActive(video)}
                      />
                      <Badge variant={video.active ? 'default' : 'secondary'}>
                        {video.active ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(video)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(video)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {editingVideo ? 'Editar Video' : 'Nuevo Video'}
            </DialogTitle>
            <DialogDescription>
              {editingVideo
                ? 'Modifique los campos que desee actualizar.'
                : 'Complete los datos para agregar un nuevo video a la playlist.'}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="video-title">Título *</Label>
              <Input
                id="video-title"
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                placeholder="Nombre del video"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="video-url">URL del video *</Label>
              <Input
                id="video-url"
                value={formData.url}
                onChange={(e) =>
                  setFormData({ ...formData, url: e.target.value })
                }
                placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/..."
              />
              <p className="text-xs text-muted-foreground">
                Pegá el link de YouTube (watch?v=, youtu.be o embed) o la URL de un video MP4
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="video-order">Orden</Label>
              <Input
                id="video-order"
                type="number"
                min={0}
                value={formData.order}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    order: parseInt(e.target.value) || 0,
                  })
                }
              />
            </div>

            <div className="flex items-center gap-3">
              <Switch
                id="video-active"
                checked={formData.active}
                onCheckedChange={(checked) =>
                  setFormData({ ...formData, active: checked })
                }
              />
              <Label htmlFor="video-active">Video activo</Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDialogOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {editingVideo ? 'Guardar Cambios' : 'Crear Video'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Confirmar Eliminación
            </DialogTitle>
            <DialogDescription>
              ¿Está seguro que desea eliminar el video{' '}
              <strong>{deletingVideo?.title}</strong>? Esta acción no se puede
              deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDelete}
              disabled={saving}
            >
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
