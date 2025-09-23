// src/app/api/creative-flow/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { fal } from '@fal-ai/client'
import OpenAI from 'openai'

// Configure services
fal.config({
  credentials: process.env.FAL_KEY || ''
})

function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not found in environment')
  }
  return new OpenAI({ apiKey })
}

export async function POST(request: NextRequest) {
  try {
    console.log('🎨 Starting Creative Flow...')
    
    // Handle FormData (file uploads) instead of JSON
    const formData = await request.formData()
    const imageAFile = formData.get('imageA') as File
    const imageBFile = formData.get('imageB') as File
    const customTransition = formData.get('customTransition') as string
    
    if (!imageAFile || !imageBFile) {
      return NextResponse.json(
        { error: 'Both image files are required' },
        { status: 400 }
      )
    }
    
    console.log('🖼️ Image A:', imageAFile.name, imageAFile.size)
    console.log('🖼️ Image B:', imageBFile.name, imageBFile.size)
    
    // Convert files to base64 for OpenAI
    const arrayBufferA = await imageAFile.arrayBuffer()
    const bufferA = Buffer.from(arrayBufferA)
    const imageAUrl = `data:${imageAFile.type};base64,${bufferA.toString('base64')}`
    
    const arrayBufferB = await imageBFile.arrayBuffer()
    const bufferB = Buffer.from(arrayBufferB)
    const imageBUrl = `data:${imageBFile.type};base64,${bufferB.toString('base64')}`
    
    // Get authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Step 1: Generate transition suggestions with OpenAI
    console.log('💡 Generating transition suggestions...')
    const openai = getOpenAIClient()
    
    const transitionResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are a video transition expert. Create 3 cinematic transition prompts for Minimax Hailuo-02 (image-to-video AI model).

TECHNICAL REQUIREMENTS:
- Start with camera movement (zoom, pan, dolly, orbit)
- Include temporal progression (gradual, sudden, rhythmic)
- Focus on smooth, continuous motion
- 15-25 words each

EXAMPLES:
- "Smooth dolly zoom out revealing transformation, cinematic lighting transition, professional color grading, fluid motion"
- "Gentle camera orbit around subject as gradual morphing occurs, soft atmospheric particles, dreamy transition"
- "Dynamic push-in with swirling energy effects, dramatic lighting shift, bold cinematic transformation"

Return your response as a JSON object with this exact structure: {"transitions": ["transition1", "transition2", "transition3"]}`
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Create 3 video transition prompts for these images:'
            },
            {
              type: 'image_url',
              image_url: { url: imageAUrl }
            },
            {
              type: 'image_url',
              image_url: { url: imageBUrl }
            }
          ]
        }
      ],
      response_format: { type: 'json_object' }
    })

    // Parse transition suggestions
    let transitions: string[] = []
    try {
      const parsed = JSON.parse(transitionResponse.choices[0]?.message?.content || '{}')
      transitions = parsed.transitions || [
        'Smooth cinematic zoom out revealing the transformation with dynamic lighting',
        'Elegant camera pan with particles and smooth morphing effects',
        'Dramatic fade transition with swirling motion and depth of field'
      ]
    } catch {
      transitions = [
        'Smooth cinematic zoom out revealing the transformation with dynamic lighting',
        'Elegant camera pan with particles and smooth morphing effects',
        'Dramatic fade transition with swirling motion and depth of field'
      ]
    }

    // Step 2: Use custom transition or first suggestion
    const selectedTransition = customTransition || transitions[0]
    console.log('🎬 Selected transition:', selectedTransition)

    // Step 3: Generate video using fal.ai Minimax
    console.log('🎥 Generating video...')
    const optimizedPrompt = `${selectedTransition}, high quality cinematic video, smooth motion, professional color grading, no artifacts, stable camera work, seamless transformation, 6 second duration`
    
    // Define extended input type to include end_image_url (supported by API but missing in types)
    interface ExtendedMinimaxInput {
      prompt: string;
      image_url: string;
      end_image_url?: string; // Optional end frame - supported by MiniMax API
      duration?: "6" | "10";
      prompt_optimizer?: boolean;
      resolution?: "512P" | "768P";
    }

    const videoResult = await fal.subscribe('fal-ai/minimax/hailuo-02/standard/image-to-video', {
      input: {
        prompt: optimizedPrompt,
        image_url: imageAUrl,        // First frame (original image)
        end_image_url: imageBUrl,    // Last frame (transformed image) - supported by API
        duration: "6" as const,
        prompt_optimizer: true,
        resolution: "768P"
      } as ExtendedMinimaxInput,
      logs: false
    })

    if (!videoResult.data?.video?.url) {
      throw new Error('No video generated by fal.ai')
    }

    const videoUrl = videoResult.data.video.url
    console.log('✅ Creative flow completed:', videoUrl)

    // Step 4: Save video to database
    console.log('💾 Saving video to database...')
    try {
      // Download video to get file info
      const videoResponse = await fetch(videoUrl)
      if (!videoResponse.ok) {
        throw new Error(`Failed to fetch video: ${videoResponse.status}`)
      }
      
      const videoBlob = await videoResponse.blob()
      const fileSize = videoBlob.size
      const contentType = videoResponse.headers.get('content-type') || 'video/mp4'
      
      // Upload to Supabase Storage
      const fileName = `videos/creative-flow-${Date.now()}-${user.id.substring(0, 8)}.mp4`
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('grafmovimento-uploads')
        .upload(fileName, videoBlob, {
          contentType,
          cacheControl: '3600'
        })
      
      if (uploadError) {
        console.error('❌ Video upload error:', uploadError)
      } else {
        // Get public URL
        const { data: { publicUrl } } = supabase.storage
          .from('grafmovimento-uploads')
          .getPublicUrl(uploadData.path)
        
        // Save to videos table
        const { data: videoRecord, error: dbError } = await supabase
          .from('videos')
          .insert({
            user_id: user.id,
            prompt: selectedTransition,
            optimized_prompt: optimizedPrompt,
            transition_description: selectedTransition,
            storage_path: uploadData.path,
            public_url: publicUrl,
            file_size: fileSize,
            duration: 6,
            resolution: '768P',
            format: 'mp4',
            source_image_url: imageAUrl.startsWith('data:') ? 'base64-image' : imageAUrl,
            end_image_url: imageBUrl.startsWith('data:') ? 'base64-image' : imageBUrl,
            model_used: 'fal-ai/minimax/hailuo-02/standard/image-to-video'
          })
          .select('*')
          .single()
        
        if (dbError) {
          console.error('❌ Database insert error:', dbError)
        } else {
          console.log('✅ Video saved to database:', videoRecord.id)
        }
      }
    } catch (saveError) {
      console.error('❌ Error saving video:', saveError)
      // Continue execution even if saving fails
    }

    return NextResponse.json({
      success: true,
      transitionSuggestions: transitions.map((transition, index) => ({
        id: `transition_${index + 1}`,
        name: `Transition ${index + 1}`,
        description: transition,
        prompt: transition,
        duration: 6,
        complexity: 'medium' as const
      })),
      video: {
        url: videoUrl,
        prompt: selectedTransition,
        optimizedPrompt,
        duration: 6
      }
    })
    
  } catch (error) {
    console.error('❌ Error in Creative Flow:', error)
    
    return NextResponse.json(
      { 
        error: 'Creative flow failed',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Creative Flow API',
    endpoint: 'POST /api/creative-flow',
    body: {
      imageA: 'File (required) - uploaded as FormData',
      imageB: 'File (required) - uploaded as FormData',
      customTransition: 'string (optional) - custom transition prompt'
    }
  })
}
