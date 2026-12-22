import { requireRole } from '@/lib/api-access'
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// GET /api/videos - List all active videos ordered by order field
export async function GET(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN","OPERADOR","MEDICO","ENFERMERO"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get('active')

    const where: Record<string, unknown> = {}
    if (activeOnly === 'true' || activeOnly === null) {
      where.active = true
    }

    const videos = await db.video.findMany({
      where,
      orderBy: { order: 'asc' },
    })

    return NextResponse.json(videos)
  } catch (error) {
    console.error('Error fetching videos:', error)
    return NextResponse.json(
      { error: 'Failed to fetch videos' },
      { status: 500 }
    )
  }
}

// POST /api/videos - Create a video
export async function POST(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { title, url, order, active } = body

    if (!title || !url) {
      return NextResponse.json(
        { error: 'title and url are required' },
        { status: 400 }
      )
    }

    const video = await db.video.create({
      data: {
        title,
        url,
        order: order !== undefined ? order : 0,
        active: active !== undefined ? active : true,
      },
    })

    return NextResponse.json(video, { status: 201 })
  } catch (error) {
    console.error('Error creating video:', error)
    return NextResponse.json(
      { error: 'Failed to create video' },
      { status: 500 }
    )
  }
}

// PUT /api/videos - Update a video
export async function PUT(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const body = await request.json()
    const { id, title, url, order, active } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Video id is required' },
        { status: 400 }
      )
    }

    const existingVideo = await db.video.findUnique({ where: { id } })
    if (!existingVideo) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404 }
      )
    }

    const updateData: Record<string, unknown> = {}
    if (title !== undefined) updateData.title = title
    if (url !== undefined) updateData.url = url
    if (order !== undefined) updateData.order = order
    if (active !== undefined) updateData.active = active

    const video = await db.video.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(video)
  } catch (error) {
    console.error('Error updating video:', error)
    return NextResponse.json(
      { error: 'Failed to update video' },
      { status: 500 }
    )
  }
}

// DELETE /api/videos?id=xxx - Delete a video
export async function DELETE(request: NextRequest) {
  try {
    const access = await requireRole(["ADMIN"])
    if (!access.ok) return access.response
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Video id is required' },
        { status: 400 }
      )
    }

    const existingVideo = await db.video.findUnique({ where: { id } })
    if (!existingVideo) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404 }
      )
    }

    await db.video.delete({ where: { id } })

    return NextResponse.json({ message: 'Video deleted successfully' })
  } catch (error) {
    console.error('Error deleting video:', error)
    return NextResponse.json(
      { error: 'Failed to delete video' },
      { status: 500 }
    )
  }
}
