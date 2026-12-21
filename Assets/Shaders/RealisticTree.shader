Shader "Custom/RealisticTree"
{
    Properties
    {
        _BarkColor ("Bark Color", Color) = (0.4, 0.3, 0.2, 1)
        _BarkGrain ("Bark Grain", Range (0, 1)) = 0.5
        _BarkDamage ("Bark Damage/Scars", Range (0, 1)) = 0.3
        _LeafColor ("Leaf Color", Color) = (0.1, 0.8, 0.2, 1)
        _LeafDensity ("Leaf Density", Range (0, 1)) = 0.8
        _LeafWind ("Leaf Wind Strength", Range (0, 1)) = 0.5
        _ShadowBias ("Shadow Bias", Range (0, 0.1)) = 0.02
        _TreeHeight ("Tree Height", Range (1, 50)) = 15
    }
    SubShader
    {
        Tags { "RenderType"="Opaque" "ForestTrees"="true" "ShadowCaster"="true" }
        LOD 300

        CGPROGRAM
        #pragma surface surf Full forwardshadows
        #pragma target 3.0

        sampler2D _BarkTexture;
        float _BarkGrain;
        float _BarkDamage;
        float4 _LeafColor;
        float _LeafDensity;
        float _LeafWind;
        float _ShadowBias;
        float _TreeHeight;

        struct Input
        {
            float2 uv_Bark;
            float2 uv_Leaf;
            float3 worldNormal;
            float3 worldPos;
            float3 worldViewDir;
        };

        void surf (Input IN, inout SurfaceOutput o)
        {
            // Determine if we're rendering bark or leaves based on world position
            float heightFactor = saturate((IN.worldPos.y - 1) / _TreeHeight);

            // Bark rendering (lower part of tree)
            if (heightFactor > 0.3)
            {
                // Sample bark texture with grain
                float2 barkUV = IN.uv_Bark * (1.0 + _BarkGrain * noise(IN.worldPos * 5.0));
                float3 barkColor = tex2D(_BarkTexture, barkUV).rgb;

                // Add damage/scarring
                float damageMask = step(0.5, noise(IN.worldPos * 3.0 + _BarkDamage * 10.0));
                barkColor = lerp(barkColor, float3(0.2, 0.15, 0.1), damageMask * 0.5);

                o.Albedo = barkColor * _BarkColor;
                o.Metallic = 0.1;
                o.Smoothness = 0.6;
                o.AO = 1.0;
            }
            else
            {
                // Leaf rendering (upper part of tree)
                float leafWind = _LeafWind * sin(TIME.y * 3.0);
                float2 leafUV = IN.uv_Leaf + float2(0, leafWind * 0.1);

                // Simple leaf texture - would be a proper leaf map in real project
                float3 leafColor = _LeafColor.rgb;

                // Add variation
                leafColor = leafColor * (0.8 + 0.2 * noise(IN.worldPos * 2.0));

                o.Albedo = leafColor;
                o.Metallic = 0.0;
                o.Smoothness = 0.0;
                o.AO = 0.8;
                o.Emission = leafColor * 0.05;
            }

            // Common: Add shadow bias to make trees look grounded
            o.Shadows = _ShadowBias;
        }
        Fallback "Nature/Tree"
    }
}