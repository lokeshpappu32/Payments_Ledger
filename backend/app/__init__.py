import os
from flask import Flask, jsonify, send_from_directory

from .config import Config
from .extensions import db, jwt, cors, limiter


def create_app(config_class=Config):
    app = Flask(__name__, static_folder="static", static_url_path="")
    app.config.from_object(config_class)

    os.makedirs(os.path.join(app.root_path, "..", "instance"), exist_ok=True)

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}}, supports_credentials=True)
    limiter.init_app(app)

    from .routes.auth import bp as auth_bp
    from .routes.companies import bp as companies_bp
    from .routes.invoices import bp as invoices_bp
    from .routes.emails import bp as emails_bp
    from .routes.public import bp as public_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(companies_bp)
    app.register_blueprint(invoices_bp)
    app.register_blueprint(emails_bp)
    app.register_blueprint(public_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    @app.errorhandler(404)
    def not_found(e):
        return jsonify({"error": "Not found."}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({"error": "Internal server error."}), 500

    # Serve the built React app (frontend/dist copied into app/static at build time).
    # Any non-/api path falls through to index.html so React Router can handle it.
    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def serve_frontend(path):
        static_dir = app.static_folder
        target = os.path.join(static_dir, path)
        if path and os.path.exists(target):
            return send_from_directory(static_dir, path)
        return send_from_directory(static_dir, "index.html")

    with app.app_context():
        db.create_all()

    return app