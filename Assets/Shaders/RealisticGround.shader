Shader "Custom/RealisticGround"
{
    Properties
    {
        _Color ("Base Color", Color) = (0.1, 0.1, 0.1, 1)
        _Metallic ("Metallic", Range (0, 1)) = 0.0
        _Smoothness ("Smoothness", Range (0, 1)) = 0.3
        _AO ("AO", Range (0, 1)) = 1.0
        _Dirt ("Dirt/Staining", Range (0, 1)) = 0.3
        _Wetness ("Wetness", Range (0, 1)) = 0.0
        _GrassAmount ("Grass Density", Range (0, 1)) = 0.5
        _GrassSpeed ("Grass Wind Speed", Range (0, 1)) = 0.1
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "Lightmap"="true" "ShadowCaster"="true" }
        LOD 200

        CGPROGRAM
        #pragma surface surf Full forward shadows
        #pragma target 3.0

        sampler2D _GrassTexture;
        float _GrassAmount;
        float _GrassSpeed;
        float4 _Color;
        float _Metallic;
        float _Smoothness;
        float _AO;
        float _Dirt;
        float _Wetness;

        struct Input
        {
            float2 uv_MainTex;
            float3 worldNormal;
            float3 worldPos;
        };

        void surf (Input IN, inout SurfaceOutput o)
        {
            // Base color from dirt/staining
            float3 baseColor = _Color.rgb * (1.0 - _Dirt) + float3(0.02, 0.01, 0.005) * _Dirt;

            // Wet areas look darker and shift color
            float3 wetColor = float3(0.08, 0.06, 0.02);
            float3 dryColor = float3(0.15, 0.12, 0.08);
            float3 finalColor = lerp(dryColor, wetColor, _Wetness) * _Color.rgb;

            // Metallic and smoothness
            o.Metallic = _Metallic;
            o.Smoothness = _Smoothness;

            // AO contribution
            o.AO = _AO;

            // Albedo
            o.Albedo = finalColor;

            // Emissive for wet spots when very wet
            o.Emission = _Wetness > 0.7 ? wetColor * 0.1 : 0;

            // Grass rendering info (handled by Unity's grass system)
            // Just pass through the grass amount
            UNITY_SETUP_GRASS_TEXTURE(IN)
        }
        Fallback "Nature/Grass"
    }
}