"""Parameterized Blender 4.0 hardware recipe template."""
import math
import os
import bpy
import bmesh

def srgb_to_linear(hex_str: str) -> tuple[float, float, float, float]:
    h = hex_str.lstrip("#")
    vals = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in vals]
    return (lin[0], lin[1], lin[2], 1.0)

def add_bevel_and_weighted_normals(obj, width=0.004, segments=2):
    bev = obj.modifiers.new(name="CNC_Bevel", type="BEVEL")
    bev.width = width
    bev.segments = segments
    bev.limit_method = "ANGLE"
    bev.angle_limit = math.radians(30.0)
    wn = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    wn.keep_sharp = True

def export_asset(root_name: str, out_glb: str):
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=True,
        export_nla_strips=True,
    )

def generate_asset(output_glb: str, width=1.6, depth=1.6, height=0.8):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    root = bpy.data.objects.new(f"Asset_Root", None)
    bpy.context.scene.collection.objects.link(root)
    # Build plinth at minY=0.0, add bevels, attach named subnodes, export
    export_asset("Asset_Root", output_glb)
