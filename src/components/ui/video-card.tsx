// components/ui/video-card.tsx

"use client"

import React, { useState, useRef } from 'react'
import { Download, Share2, Heart, MoreVertical, Play } from 'lucide-react'
import { cn } from '@/lib/utils'
import { WaveBarsLoader } from './loading-states'

interface VideoCardProps {
  id: string
  title: string
  thumbnail?: string
  videoUrl?: string
  duration?: string
  status?: 'completed' | 'processing' | 'failed'
  views?: number
  likes?: number
  className?: string
  onDownload?: () => void
  onShare?: () => void
  onLike?: () => void
}

export const VideoCard: React.FC<VideoCardProps> = ({
  id,
  title,
  thumbnail,
  videoUrl,
  duration = "0:00",
  status = 'completed',
  views = 0,
  likes = 0,
  className,
  onDownload,
  onShare,
  onLike,
  ...props
}) => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isLiked, setIsLiked] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const handlePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleLike = () => {
    setIsLiked(!isLiked)
    onLike?.()
  }

  if (status === 'processing') {
    return (
      <div className={cn(
        "relative bg-gray-900/50 rounded-lg overflow-hidden",
        "border border-gray-800 backdrop-blur-sm",
        className
      )}>
        <div className="aspect-video flex items-center justify-center">
          <WaveBarsLoader />
        </div>
        <div className="p-4">
          <h3 className="text-white font-medium truncate">{title}</h3>
          <p className="text-gray-400 text-sm">Processing video...</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(
      "group relative bg-gradient-to-br from-gray-900/80 to-gray-800/80 rounded-2xl overflow-hidden",
      "border border-gray-700/50 hover:border-purple-500/30 transition-all duration-300",
      "hover:transform hover:scale-[1.03] hover:shadow-2xl hover:shadow-purple-500/10",
      "backdrop-blur-md",
      className
    )}>
      
      {/* Video/Thumbnail Container */}
      <div className="relative aspect-[16/10] overflow-hidden">
        {videoUrl ? (
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            poster={thumbnail}
            onEnded={() => setIsPlaying(false)}
          >
            <source src={videoUrl} type="video/mp4" />
          </video>
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-purple-600 to-cyan-600 flex items-center justify-center">
            <Play className="w-12 h-12 text-white/80" />
          </div>
        )}

        {/* Play Button Overlay */}
        {videoUrl && !isPlaying && (
          <div 
            className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100 transition-all duration-300 cursor-pointer"
            onClick={handlePlay}
          >
            <div className="w-20 h-20 bg-purple-600/80 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-purple-500/90 transition-all duration-200 hover:scale-110">
              <Play className="w-8 h-8 text-white ml-1" />
            </div>
          </div>
        )}

        {/* Duration Badge */}
        {duration !== "0:00" && (
          <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-1 rounded">
            {duration}
          </div>
        )}

        {/* Status Badge */}
        {status === 'failed' && (
          <div className="absolute top-2 left-2 bg-red-500 text-white text-xs px-2 py-1 rounded">
            Failed
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-6">
        <h3 className="text-white font-semibold text-lg truncate mb-3 group-hover:text-purple-400 transition-colors">
          {title}
        </h3>
        
        {/* Stats */}
        <div className="flex items-center justify-between text-sm text-gray-400 mb-4">
          <span className="font-medium">{views.toLocaleString()} views</span>
          <span className="font-medium">{likes} likes</span>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleLike}
              className={cn(
                "p-3 rounded-xl transition-all duration-200 hover:scale-105",
                isLiked 
                  ? "bg-red-500/20 text-red-400 border border-red-500/30" 
                  : "bg-gray-800/50 text-gray-300 hover:bg-gray-700/70 border border-gray-700/50"
              )}
            >
              <Heart className="w-5 h-5" fill={isLiked ? "currentColor" : "none"} />
            </button>

            <button
              onClick={onShare}
              className="p-3 rounded-xl bg-gray-800/50 text-gray-300 hover:bg-gray-700/70 border border-gray-700/50 transition-all duration-200 hover:scale-105"
            >
              <Share2 className="w-5 h-5" />
            </button>

            {videoUrl && (
              <button
                onClick={onDownload}
                className="p-3 rounded-xl bg-purple-600/20 text-purple-400 hover:bg-purple-600/30 border border-purple-500/30 transition-all duration-200 hover:scale-105"
              >
                <Download className="w-5 h-5" />
              </button>
            )}
          </div>

          <button className="p-3 rounded-xl bg-gray-800/50 text-gray-300 hover:bg-gray-700/70 border border-gray-700/50 transition-all duration-200 hover:scale-105">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

export default VideoCard