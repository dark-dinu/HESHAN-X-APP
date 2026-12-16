import mongoose, { Schema, model, models } from 'mongoose'

const MusicTrendSchema = new Schema(
  {
    trackId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true },
    artist: { type: String, default: 'HESHAN OFC Audio' },
    thumbnail: { type: String, default: '' },
    duration: { type: String, default: '' },
    views: { type: String, default: '' },
    url: { type: String, required: true },
    searchCount: { type: Number, default: 1, index: true },
    playCount: { type: Number, default: 0 },
  },
  { timestamps: true }
)

const MusicTrend = models.MusicTrend || model('MusicTrend', MusicTrendSchema)
export default MusicTrend
