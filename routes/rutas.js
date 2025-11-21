import { Router } from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import { users, requireAuth, requireRole } from "../auth/auth.js";
import {
    nuevoProducto,
    mostrarProductos,
    buscarProductoPorID,
    editarProducto,
    borrarProducto,
    buscarProductoPorNombre,
    comprarProducto,
} from "../bd/productosBD.js";
import {
    nuevoUsuario,
    mostrarUsuarios,
    buscarUsuarioPorID,
    editarUsuario,
    borrarUsuario,
} from "../bd/usuariosBD.js";

// Multer setup
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(process.cwd(), "public", "uploads"));
    },
    filename: function (req, file, cb) {
        const unique = Date.now() + "-" + file.originalname.replace(/\s+/g, "_");
        cb(null, unique);
    },
});
const upload = multer({ storage });

const router = Router();

const categorias = ["Hombre", "Mujer", "Niños", "Accesorios"];

router.get("/", (req, res) => {
    if (req.session && req.session.user) return res.redirect("/home");
    return res.render("login", { error: null });
});

router.get("/login", (req, res) => {
    return res.redirect("/");
});

router.post("/login", (req, res) => {
    const { username, password } = req.body;
    const found = users.find((u) => u.username === username && u.password === password);
    if (!found) {
        return res.status(401).render("login", { error: "Credenciales inválidas" });
    }
    req.session.user = { username: found.username, role: found.role };
    return res.redirect("/home");
});

router.get("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/");
    });
});

router.get("/home", requireAuth, (req, res) => {
    const user = req.session.user;
    res.render("home", { categorias, user });
});

router.get("/info/:c/:texto", (req, res) => {
    const c = req.params.c;
    const texto = req.params.texto;
    res.render("info", { c, texto });
});

router.get("/productos", async (req, res) => {
    try {
        const { categoria } = req.query;
        let productosBD = await mostrarProductos();
        if (categoria) {
            productosBD = productosBD.filter((p) => p.categoria === categoria);
        }
        console.log("GET /productos - items:", productosBD.length);
        res.render("mostrarProductos", { productosBD });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Formulario nuevo producto
router.get("/nuevoProducto", requireAuth, (req, res) => {
    res.render("nuevoProducto");
});

// Crear producto
router.post("/nuevoProducto", requireAuth, async (req, res) => {
    try {
        await nuevoProducto(req.body);
        res.redirect("/productos");
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Editar producto (form)
router.get("/editarProducto/:id", requireAuth, async (req, res) => {
    try {
        const id = req.params.id;
        const productoBD = await buscarProductoPorID(id);
        if (!productoBD) return res.status(404).send("Producto no encontrado");
        res.render("editarProducto", { productoBD });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Guardar edición
router.post("/editarProducto", requireAuth, async (req, res) => {
    try {
        await editarProducto(req.body);
        res.redirect("/productos");
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Borrar producto
router.get("/borrarProducto/:id", requireAuth, async (req, res) => {
    try {
        const id = req.params.id;
        await borrarProducto(id);
        res.redirect("/productos");
    } catch (err) {
        res.status(500).send(err.message);
    }
});

// Comprar producto
router.post("/comprarProducto", requireAuth, async (req, res) => {
    try {
        const { id, cantidad } = req.body;
        await comprarProducto({ id, cantidad });
        res.redirect("/productos");
    } catch (err) {
        res.status(400).send(err.message);
    }
});

// Buscar por nombre
router.post("/buscarProducto", requireAuth, async (req, res) => {
    try {
        const productosBD = await buscarProductoPorNombre(req.body.buscar);
        res.render("mostrarProductos", { productosBD });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/usuarios', requireRole('user'), async (req, res) => {
    try {
        const usuarios = await mostrarUsuarios();
        res.render('mostrarUsuarios', { usuarios });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/nuevoUsuario', requireRole('user'), (req, res) => {
    res.render('nuevoUsuario');
});

router.post('/nuevoUsuario', requireRole('user'), upload.single('avatar'), async (req, res) => {
    try {
        const { nombre, email } = req.body;
        const avatar = req.file ? req.file.filename : null;
        await nuevoUsuario({ nombre, email, avatar });
        res.redirect('/usuarios');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/perfil/:id', requireRole('user'), async (req, res) => {
    try {
        const id = req.params.id;
        const usuario = await buscarUsuarioPorID(id);
        if (!usuario) return res.status(404).send('Usuario no encontrado');
        res.render('perfilUsuario', { usuario });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/editarUsuario/:id', requireRole('user'), async (req, res) => {
    try {
        const id = req.params.id;
        const usuario = await buscarUsuarioPorID(id);
        if (!usuario) return res.status(404).send('Usuario no encontrado');
        res.render('editarUsuario', { usuario });
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.post('/editarUsuario', requireRole('user'), upload.single('avatar'), async (req, res) => {
    try {
        const { id, nombre, email } = req.body;
        const usuarioActual = await buscarUsuarioPorID(id);
        if (!usuarioActual) return res.status(404).send('Usuario no encontrado');

        let avatarFilename = usuarioActual.avatar || null;
        if (req.file) {
            if (avatarFilename) {
                const rutaAntigua = path.join(process.cwd(), 'public', 'uploads', avatarFilename);
                fs.unlink(rutaAntigua, (err) => { if (err) console.warn('No se pudo borrar archivo anterior:', err.message); });
            }
            avatarFilename = req.file.filename;
        }

        await editarUsuario({ id, nombre, email, avatar: avatarFilename });
        res.redirect('/perfil/' + id);
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/borrarUsuario/:id', requireRole('user'), async (req, res) => {
    try {
        const id = req.params.id;
        const usuario = await buscarUsuarioPorID(id);
        if (!usuario) return res.status(404).send('Usuario no encontrado');

        if (usuario.avatar) {
            const ruta = path.join(process.cwd(), 'public', 'uploads', usuario.avatar);
            fs.unlink(ruta, (err) => { if (err) console.warn('No se pudo borrar avatar:', err.message); });
        }

        await borrarUsuario(id);
        res.redirect('/usuarios');
    } catch (err) {
        res.status(500).send(err.message);
    }
});

router.get('/admin/dashboard', requireRole('admin'), (req, res) => {
    res.render('adminDashboard', { user: req.session.user });
});

export default router;