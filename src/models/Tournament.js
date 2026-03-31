import mongoose from 'mongoose'

/** One MongoDB document per tournament (`data` matches the React app tournament object). */
const tournamentSchema = new mongoose.Schema(
  {
    tournamentId: { type: String, required: true, unique: true, index: true },
    data: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true },
)

export default mongoose.model('Tournament', tournamentSchema)
