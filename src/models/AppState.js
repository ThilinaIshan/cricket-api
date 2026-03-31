import mongoose from 'mongoose'

/** Single-document app state: same shape as the React app `{ tournaments: [...] }`. */
const appStateSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'singleton', unique: true, index: true },
    tournaments: { type: mongoose.Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
)

export default mongoose.model('AppState', appStateSchema)
