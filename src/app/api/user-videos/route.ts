// src/app/api/user-videos/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    console.log('🎥 Fetching user videos...')
    
    // Get authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Get search params
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = (page - 1) * limit

    // Fetch user's videos from database
    const { data: videos, error: fetchError } = await supabase
      .from('videos')
      .select(`
        id,
        prompt,
        transition_description,
        public_url,
        file_size,
        duration,
        resolution,
        format,
        created_at,
        source_image_url,
        end_image_url
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (fetchError) {
      console.error('❌ Error fetching videos:', fetchError)
      return NextResponse.json(
        { error: 'Failed to fetch videos' },
        { status: 500 }
      )
    }

    // Get total count for pagination
    const { count: totalCount, error: countError } = await supabase
      .from('videos')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id)

    if (countError) {
      console.error('❌ Error counting videos:', countError)
    }

    // Transform data for frontend
    const transformedVideos = videos.map((video) => ({
      id: video.id,
      title: video.transition_description || video.prompt || 'Video Generated',
      videoUrl: video.public_url,
      thumbnail: video.source_image_url !== 'base64-image' ? video.source_image_url : undefined,
      duration: video.duration ? `0:${video.duration.toString().padStart(2, '0')}` : '0:06',
      type: 'video' as const,
      fileSize: video.file_size,
      resolution: video.resolution,
      format: video.format,
      createdAt: new Date(video.created_at).toISOString(),
      views: Math.floor(Math.random() * 100), // TODO: Implement real view tracking
      likes: Math.floor(Math.random() * 20)   // TODO: Implement real like system
    }))

    console.log(`✅ Fetched ${transformedVideos.length} videos for user ${user.id}`)

    return NextResponse.json({
      success: true,
      videos: transformedVideos,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        hasMore: (totalCount || 0) > offset + limit
      }
    })

  } catch (error) {
    console.error('❌ Error in user videos API:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch videos',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Allow GET for fetching videos
export async function OPTIONS() {
  return NextResponse.json({ methods: ['GET'] })
}

