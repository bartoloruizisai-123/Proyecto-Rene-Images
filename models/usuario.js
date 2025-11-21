import mongoose from "mongoose";

const usuarioSchema = new mongoose.Schema({
    nombre: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true },
    avatar: { type: String, default: null },
    createdAt: { type: Date, default: Date.now },
});

export default mongoose.model("Usuario", usuarioSchema);
