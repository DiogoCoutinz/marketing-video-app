// src/app/api/generate-transition-suggestions/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import OpenAI from 'openai'

// Configure OpenAI
function getOpenAIClient() {
  const apiKey = process.env.OPENAI_API_KEY
  
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY not found in environment')
  }
  
  return new OpenAI({
    apiKey: apiKey,
  })
}

export async function POST(request: NextRequest) {
  try {
    console.log('💡 Starting Transition Suggestions Generation...')
    
    // Handle FormData (file uploads)
    const formData = await request.formData()
    const imageAFile = formData.get('imageA') as File
    const imageBFile = formData.get('imageB') as File
    
    if (!imageAFile || !imageBFile) {
      return NextResponse.json(
        { error: 'Both image files are required' },
        { status: 400 }
      )
    }
    
    console.log('🖼️ Image A:', imageAFile.name, imageAFile.size)
    console.log('🖼️ Image B:', imageBFile.name, imageBFile.size)
    
    // Get authenticated user
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Convert files to base64 for OpenAI
    const arrayBufferA = await imageAFile.arrayBuffer()
    const bufferA = Buffer.from(arrayBufferA)
    
    // Fix MIME type for OpenAI compatibility (.jpg -> .jpeg)
    let mimeTypeA = imageAFile.type
    if (mimeTypeA === 'image/jpg') {
      mimeTypeA = 'image/jpeg'
    }
    if (imageAFile.name.toLowerCase().endsWith('.jpg') || imageAFile.name.toLowerCase().endsWith('.jpeg')) {
      mimeTypeA = 'image/jpeg'
    }
    
    const imageAUrl = `data:${mimeTypeA};base64,${bufferA.toString('base64')}`
    
    // Same for image B
    const arrayBufferB = await imageBFile.arrayBuffer()
    const bufferB = Buffer.from(arrayBufferB)
    
    let mimeTypeB = imageBFile.type
    if (mimeTypeB === 'image/jpg') {
      mimeTypeB = 'image/jpeg'
    }
    if (imageBFile.name.toLowerCase().endsWith('.jpg') || imageBFile.name.toLowerCase().endsWith('.jpeg')) {
      mimeTypeB = 'image/jpeg'
    }
    
    const imageBUrl = `data:${mimeTypeB};base64,${bufferB.toString('base64')}`

    // Generate transition suggestions with OpenAI (NO VIDEO GENERATION)
    console.log('💡 Generating transition suggestions only...')
    const openai = getOpenAIClient()
    
    const transitionResponse = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `You are an expert video transition designer. Analyze these two images and create exactly 3 creative transition suggestions.

REQUIREMENTS:
- Each suggestion should describe how to transition FROM image A TO image B
- Focus on movement, effects, and visual flow
- Make suggestions diverse: one smooth, one dynamic, one creative
- Keep descriptions clear and actionable

RETURN FORMAT: Return as JSON: {"suggestions": [{"id": "suggestion_1", "name": "Transition Name", "description": "Clear description of the transition effect", "prompt": "Detailed prompt for video generation", "duration": 4, "complexity": "medium"}]}

The suggestions should be ready for video generation but this API only returns suggestions, no video generation.`
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Create 3 transition suggestions between these images:'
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
    const transitionContent = transitionResponse.choices[0]?.message?.content
    if (!transitionContent) {
      throw new Error('Empty response from OpenAI')
    }

    let transitionSuggestions = []
    
    try {
      const parsed = JSON.parse(transitionContent)
      if (parsed.suggestions && Array.isArray(parsed.suggestions)) {
        transitionSuggestions = parsed.suggestions
      }
    } catch (parseError) {
      console.error('❌ Error parsing transition suggestions:', parseError)
      // Fallback suggestions
      transitionSuggestions = [
        {
          id: 'smooth_fade',
          name: 'Smooth Fade',
          description: 'Elegant transition with smooth crossfade effect',
          prompt: 'Create a smooth crossfade transition with elegant blending',
          duration: 4,
          complexity: 'simple'
        },
        {
          id: 'dynamic_morph',
          name: 'Dynamic Morph',
          description: 'Energetic morphing transition with fluid movement',
          prompt: 'Create a dynamic morphing transition with fluid motion effects',
          duration: 4,
          complexity: 'medium'
        },
        {
          id: 'creative_reveal',
          name: 'Creative Reveal',
          description: 'Creative reveal with particle effects and depth',
          prompt: 'Create a creative reveal transition with particle effects and depth',
          duration: 5,
          complexity: 'medium'
        }
      ]
    }

    console.log('✅ Transition suggestions generated:', transitionSuggestions.length)

    // Return ONLY suggestions, NO video generation
    return NextResponse.json({
      success: true,
      transitionSuggestions: transitionSuggestions.slice(0, 3)
    })
    
  } catch (error) {
    console.error('❌ Error generating transition suggestions:', error)
    
    return NextResponse.json(
      { 
        error: 'Failed to generate transition suggestions',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

// Allow GET for testing
export async function GET() {
  return NextResponse.json({
    message: 'Transition Suggestions API',
    endpoint: 'POST /api/generate-transition-suggestions',
    body: {
      imageA: 'File (required) - uploaded as FormData',
      imageB: 'File (required) - uploaded as FormData'
    }
  })
}
