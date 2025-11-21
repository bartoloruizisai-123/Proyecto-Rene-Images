import Usuario from "../models/usuario.js";

export async function nuevoUsuario({ nombre, email, avatar }) {
    const usuario = new Usuario({ nombre, email, avatar });
    const respuestaMongo = await usuario.save();
    return respuestaMongo;
}

export async function mostrarUsuarios() {
    const usuariosBD = await Usuario.find({});
    return usuariosBD;
}

export async function buscarUsuarioPorID(id) {
    const usuarioBD = await Usuario.findById(id);
    return usuarioBD;
}

export async function editarUsuario({ id, nombre, email, avatar }) {
    const update = {
        nombre,
        email,
        avatar,
    };
    const respuestaMongo = await Usuario.findByIdAndUpdate(id, update, { new: true });
    return respuestaMongo;
}

export async function borrarUsuario(id) {
    const respuesta = await Usuario.findByIdAndDelete(id);
    return respuesta;
}
