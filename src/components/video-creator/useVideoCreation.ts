// components/VideoCreator/useVideoCreation.ts

'use client'

import { useState } from 'react'
import { ImageAnalysis, TransitionSuggestion } from '@/lib/types'
import { ViralTemplate } from '@/lib/types'

export interface UploadedImageData {
  name: string;
  size: number;
  type: string;
  preview: string;
  file?: File;
}


export type ScenarioType = 'magic' | 'creative' | 'viral' | null;

export function useVideoCreation() {
  // Main state
  const [uploadedImage, setUploadedImage] = useState<UploadedImageData | null>(null)
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [selectedScenario, setSelectedScenario] = useState<ScenarioType>(null)
  const [selectedMethod, setSelectedMethod] = useState<ScenarioType>(null)
  
  // Magic scenario states
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [selectedMagicScenario, setSelectedMagicScenario] = useState<string | null>(null)
  const [selectedMagicOption, setSelectedMagicOption] = useState<string | null>(null)
  const [customMagicInput, setCustomMagicInput] = useState('')
  const [customPrompt] = useState('')
  const [showCustomPrompt] = useState(false)
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null)
  const [generationPrompt, setGenerationPrompt] = useState('')
  const [showWaveLoader, setShowWaveLoader] = useState(false)
  const [showImageProcessing, setShowImageProcessing] = useState(false)
  
  // Creative scenario states
  const [uploadedImageB, setUploadedImageB] = useState<UploadedImageData | null>(null)
  const [imageBPreview, setImageBPreview] = useState<string | null>(null)
  const [isOptimizingPrompt] = useState(false)
  const [optimizedPrompt] = useState('')
  const [promptImprovements] = useState<string[]>([])
  
  // Viral scenario states
  const [selectedTemplate, setSelectedTemplate] = useState<ViralTemplate | null>(null)
  const [viralTemplateConfirmed, setViralTemplateConfirmed] = useState(false)
  
  // Shared transition/video states
  const [isLoadingTransitions, setIsLoadingTransitions] = useState(false)
  const [transitionSuggestions, setTransitionSuggestions] = useState<TransitionSuggestion[]>([])
  const [selectedTransition, setSelectedTransition] = useState<TransitionSuggestion | null>(null)
  const [selectedTransitionOption, setSelectedTransitionOption] = useState<string | null>(null)
  const [customTransitionPrompt, setCustomTransitionPrompt] = useState('')
  const [showCustomTransition] = useState(false)
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false)
  const [videoProgress, setVideoProgress] = useState(0)
  const [processingId] = useState<string | null>(null)
  const [finalVideoUrl, setFinalVideoUrl] = useState<string | null>(null)

  // Video generation tasks
  const videoGenerationTasks = [
    {
      id: 'prepare-assets',
      title: 'Preparando recursos',
      description: 'Organizando imagens e configurações',
      duration: 2000
    },
    {
      id: 'apply-transitions',
      title: 'Aplicando transições',
      description: 'Criando efeitos visuais e animações',
      duration: 3000
    },
    {
      id: 'render-frames',
      title: 'Renderizando frames',
      description: 'Processando cada quadro do vídeo',
      duration: 4000
    },
    {
      id: 'encode-video',
      title: 'Codificando vídeo',
      description: 'Finalizando arquivo de saída',
      duration: 2000
    }
  ]

  // Handler functions
  const handleFileSelect = (file: File, preview: string) => {
    setUploadedImage({
      name: file.name,
      size: file.size,
      type: file.type,
      preview: preview
    })
    setImageFile(file)
  }

  const handleFileRemove = () => {
    setUploadedImage(null)
    setImageFile(null)
    // Reset all scenario states
    setSelectedScenario(null)
    setSelectedMethod(null)
    setSelectedMagicScenario(null)
    setSelectedMagicOption(null)
    setCustomMagicInput('')
    setShowWaveLoader(false)
    setShowImageProcessing(false)
    setAnalysis(null)
    setGeneratedImageUrl(null)
    setUploadedImageB(null)
    setImageBPreview(null)
    setSelectedTemplate(null)
    setViralTemplateConfirmed(false)
    setSelectedTransition(null)
    setSelectedTransitionOption(null)
    setFinalVideoUrl(null)
  }

  const selectScenario = (scenario: ScenarioType) => {
    setSelectedScenario(scenario)
    
    // Start scenario-specific logic
    if (scenario === 'magic' && imageFile) {
      analyzeImage(imageFile)
    } else if (scenario === 'creative' && imageFile) {
      loadTransitionSuggestions()
    }
  }

  // Magic scenario functions - CLEAN & LEAN
  const analyzeImage = async (file: File) => {
    setIsAnalyzing(true)
    setAnalysisError(null)
    
    try {
      console.log('🪄 LEAN: Analyzing image for Magic flow')
      
      // Use clean analyze-image API directly
      const formData = new FormData()
      formData.append('image', file)
      
      const response = await fetch('/api/analyze-image', {
        method: 'POST',
        body: formData
      })
      
      if (!response.ok) {
        throw new Error(`Analysis failed: ${response.status}`)
      }
      
      const result = await response.json()
      if (!result.success) {
        throw new Error(result.error || 'Analysis failed')
      }
      
      const realAnalysis = result.analysis
      console.log('✅ LEAN: Analysis completed:', realAnalysis)
      
      setAnalysis(realAnalysis)
      setIsAnalyzing(false)
    } catch (error) {
      console.error('❌ LEAN: Analysis error:', error)
      setAnalysisError(error instanceof Error ? error.message : 'Analysis failed')
      setIsAnalyzing(false)
    }
  }

  const selectMagicScenario = async (scenarioId: string) => {
    console.log('🪄 LEAN: Magic scenario selected:', scenarioId)
    
    if (!uploadedImage?.preview || !analysis) {
      console.log('❌ LEAN: Missing image or analysis')
      return
    }
    
    setSelectedMagicScenario(scenarioId)
    setIsGeneratingImage(true)
    setShowImageProcessing(true)
    
    try {
      // Get custom prompt if needed
      let customPrompt = undefined
      if (scenarioId === 'custom') {
        customPrompt = customMagicInput.trim()
      }
      
      console.log('🚀 LEAN: Calling Magic Flow API')
      
      // Call clean Magic Flow API
      const response = await fetch('/api/magic-flow', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageUrl: uploadedImage.preview,
          selectedScenario: scenarioId,
          customPrompt
        })
      })
      
      const result = await response.json()
      
      if (!response.ok) {
        throw new Error(result.details || result.error || 'Magic flow failed')
      }
      
      if (!result.success || !result.finalImage?.url) {
        throw new Error('No final image received from Magic Flow')
      }
      
      console.log('✅ LEAN: Magic flow completed')
      
      setGeneratedImageUrl(result.finalImage.url)
      setGenerationPrompt(result.finalImage.prompt)
      setShowImageProcessing(false)
      
    } catch (error) {
      console.error('❌ LEAN: Magic flow error:', error)
      alert(`Magic flow failed: ${error instanceof Error ? error.message : 'Unknown error'}`)
      setShowImageProcessing(false)
    } finally {
      setIsGeneratingImage(false)
    }
  }

  // Creative scenario functions
  const handleImageBSelect = (file: File, preview: string) => {
    const imageData: UploadedImageData = {
      name: file.name,
      size: file.size,
      type: file.type,
      preview: preview,
      file: file
    }
    setUploadedImageB(imageData)
    setImageBPreview(preview)
    loadTransitionSuggestions()
  }

  const handleImageBRemove = () => {
    setUploadedImageB(null)
    setImageBPreview(null)
  }

  // Shared functions
  const loadTransitionSuggestions = async () => {
    if (!imageFile) return
    if (isLoadingTransitions) return // 🛡️ Prevent multiple simultaneous calls
    
    setIsLoadingTransitions(true)
    
    try {
      let secondImage: File | null = null
      
      if (uploadedImageB && uploadedImageB.file) {
        secondImage = uploadedImageB.file
      } else if (selectedScenario === 'magic' && generatedImageUrl) {
        const response = await fetch(generatedImageUrl)
        const blob = await response.blob()
        secondImage = new File([blob], 'generated-image.jpg', { type: 'image/jpeg' })
      }
      
      if (!secondImage) {
        setTransitionSuggestions([
          {
            id: 'smooth_reveal',
            name: 'Revelação Suave',
            description: 'Transição elegante que revela gradualmente a transformação',
            prompt: 'Create a smooth, elegant transition that gradually reveals the transformation',
            duration: 3,
            complexity: 'simple'
          },
          {
            id: 'dynamic_morph',
            name: 'Transformação Dinâmica',
            description: 'Mudança energética com efeitos de morphing e movimento fluido',
            prompt: 'Create a dynamic morphing transition with fluid movement and energetic effects',
            duration: 4,
            complexity: 'medium'
          },
          {
            id: 'cinematic_fade',
            name: 'Fade Cinematográfico',
            description: 'Transição profissional com fade suave e efeitos de profundidade',
            prompt: 'Create a cinematic fade transition with professional depth effects and smooth blending',
            duration: 5,
            complexity: 'simple'
          }
        ])
        setIsLoadingTransitions(false)
        return
      }
      
      // LEAN: Use Creative Flow API directly for transition suggestions
      const formData = new FormData()
      formData.append('imageA', imageFile)
      formData.append('imageB', secondImage)
      if (selectedMagicScenario) {
        formData.append('concept', selectedMagicScenario)
      }
      if (analysis?.style) {
        formData.append('style', analysis.style)
      }
      
      const response = await fetch('/api/creative-flow', {
        method: 'POST',
        body: formData
      })
      
      if (!response.ok) {
        throw new Error(`Creative flow failed: ${response.status}`)
      }
      
      const result = await response.json()
      if (!result.success) {
        throw new Error(result.error || 'Creative flow failed')
      }
      
      // Extract suggestions from the creative flow result
      const suggestions = result.transitionSuggestions || []
      setTransitionSuggestions(suggestions)
      
      // 🎥 CAPTURE VIDEO URL if available
      if (result.video?.url) {
        console.log('🎬 Video generated:', result.video.url)
        setFinalVideoUrl(result.video.url)
        setIsGeneratingVideo(false)
      }
    } catch (error) {
      console.error('Error loading transitions:', error)
      // Provide fallback suggestions
      setTransitionSuggestions([
        {
          id: 'smooth_reveal',
          name: 'Revelação Suave',
          description: 'Transição elegante que revela gradualmente a transformação',
          prompt: 'Create a smooth, elegant transition that gradually reveals the transformation',
          duration: 3,
          complexity: 'simple'
        },
        {
          id: 'dynamic_morph',
          name: 'Transformação Dinâmica',
          description: 'Mudança energética com efeitos de morphing e movimento fluido',
          prompt: 'Create a dynamic morphing transition with fluid movement and energetic effects',
          duration: 4,
          complexity: 'medium'
        },
        {
          id: 'cinematic_fade',
          name: 'Fade Cinematográfico',
          description: 'Transição profissional com fade suave e efeitos de profundidade',
          prompt: 'Create a cinematic fade transition with professional depth effects and smooth blending',
          duration: 5,
          complexity: 'simple'
        }
      ])
    } finally {
      setIsLoadingTransitions(false)
    }
  }

  const selectTransition = (transition: TransitionSuggestion) => {
    setSelectedTransition(transition)
  }

  const generateVideo = async (transition?: TransitionSuggestion) => {
    const transitionToUse = transition || selectedTransition
    console.log('🔥 generateVideo called')
    console.log('🔥 imageFile:', imageFile)
    console.log('🔥 transition passed:', transition)
    console.log('🔥 selectedTransition:', selectedTransition)
    console.log('🔥 transitionToUse:', transitionToUse)
    
    if (!imageFile || !transitionToUse) {
      console.log('🔥 Early return - missing imageFile or transition')
      return
    }
    
    console.log('🔥 Starting video generation')
    setIsGeneratingVideo(true)
    setVideoProgress(0)
    
    // Mock video generation with progress simulation
    const progressInterval = setInterval(() => {
      setVideoProgress(prev => {
        const next = prev + Math.random() * 15 + 5
        
        if (next >= 100) {
          clearInterval(progressInterval)
          setTimeout(() => {
            setFinalVideoUrl('https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4')
            setIsGeneratingVideo(false)
          }, 500)
          return 100
        }
        
        return next
      })
    }, 300)
  }

  const downloadVideo = () => {
    if (finalVideoUrl) {
      const a = document.createElement('a')
      a.href = finalVideoUrl
      a.download = 'generated-video.mp4'
      a.click()
    }
  }

  const resetToStart = () => {
    setSelectedScenario(null)
    handleFileRemove()
  }

  return {
    // State
    uploadedImage,
    imageFile,
    selectedScenario,
    selectedMethod,
    isAnalyzing,
    analysis,
    analysisError,
    selectedMagicScenario,
    selectedMagicOption,
    customMagicInput,
    customPrompt,
    showCustomPrompt,
    isGeneratingImage,
    generatedImageUrl,
    generationPrompt,
    showWaveLoader,
    showImageProcessing,
    uploadedImageB,
    imageBPreview,
    isOptimizingPrompt,
    optimizedPrompt,
    promptImprovements,
    selectedTemplate,
    viralTemplateConfirmed,
    isLoadingTransitions,
    transitionSuggestions,
    selectedTransition,
    selectedTransitionOption,
    customTransitionPrompt,
    showCustomTransition,
    isGeneratingVideo,
    videoProgress,
    processingId,
    finalVideoUrl,
    videoGenerationTasks,
    
    // Actions
    handleFileSelect,
    handleFileRemove,
    selectScenario,
    analyzeImage,
    selectMagicScenario,
    handleImageBSelect,
    handleImageBRemove,
    loadTransitionSuggestions,
    selectTransition,
    generateVideo,
    downloadVideo,
    resetToStart,
    setSelectedMethod,
    setSelectedMagicOption,
    setCustomMagicInput,
    setSelectedTemplate,
    setViralTemplateConfirmed,
    setSelectedTransition,
    setSelectedTransitionOption,
    setCustomTransitionPrompt,
    setUploadedImage,
    setUploadedImageB,
    setImageBPreview
  }
}
