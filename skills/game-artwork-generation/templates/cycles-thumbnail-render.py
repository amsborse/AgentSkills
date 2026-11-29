"""Render a 512x512 transparent RGBA catalog thumbnail via Blender 4.0 Cycles."""
import math
import subprocess
import sys
import bpy
from mathutils import Vector

def render_thumbnail(glb_path: str, out_png: str, out_webp: str):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb_path)

    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 512
    scene.render.resolution_y = 512
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.view_settings.view_transform = "AgX"

    # Compute bounding box of imported meshes (ignoring Collision_Proxy)
    pts = []
    for obj in scene.objects:
        if obj.type == "MESH" and "Collision_Proxy" not in obj.name:
            pts.extend([obj.matrix_world @ Vector(c) for c in obj.bound_box])
    center = sum(pts, Vector((0, 0, 0))) / max(1, len(pts))
    span = max((max(p[i] for p in pts) - min(p[i] for p in pts)) for i in range(3))

    cam_data = bpy.data.cameras.new("ThumbCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = span * 1.45
    cam = bpy.data.objects.new("ThumbCam", cam_data)
    scene.collection.objects.link(cam)
    az, pitch = math.radians(34), math.radians(34)
    dist = 8.0
    cam.location = center + Vector((
        dist * math.cos(pitch) * math.sin(az),
        dist * math.sin(pitch),
        dist * math.cos(pitch) * math.cos(az),
    ))
    direction = center - cam.location
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    scene.camera = cam

    scene.render.filepath = out_png
    bpy.ops.render.render(write_still=True)
    subprocess.run(["cwebp", "-q", "88", "-alpha_q", "95", out_png, "-o", out_webp], check=True)
