#!/usr/bin/env python3
"""Enrich mechanisms.json with math sections while preserving existing fields."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / "app" / "data" / "mechanisms.json"

MATH: dict[str, dict] = {
    "backpropagation": {
        "overview": "Gradients of a scalar loss with respect to all parameters are computed by reverse-mode automatic differentiation (the chain rule applied layer by layer).",
        "formulas": [
            {
                "label": "Forward map",
                "latex": "z^{(l)}=W^{(l)}a^{(l-1)}+b^{(l)},\\quad a^{(l)}=\\sigma(z^{(l)})",
                "explanation": "Layer l applies an affine transform then a nonlinearity.",
            },
            {
                "label": "Local gradient",
                "latex": "\\delta^{(l)}=\\frac{\\partial\\mathcal{L}}{\\partial z^{(l)}}=\\bigl((W^{(l+1)})^{\\mathsf T}\\delta^{(l+1)}\\bigr)\\odot\\sigma'(z^{(l)})",
                "explanation": "Error signal δ is pushed backward and gated by the activation derivative.",
            },
            {
                "label": "Parameter update",
                "latex": "\\frac{\\partial\\mathcal{L}}{\\partial W^{(l)}}=\\delta^{(l)}(a^{(l-1)})^{\\mathsf T},\\quad W\\leftarrow W-\\eta\\,\\partial\\mathcal{L}/\\partial W",
                "explanation": "SGD (or Adam, etc.) steps in the negative gradient direction.",
            },
        ],
    },
    "backpropagation-through-time": {
        "overview": "BPTT treats an RNN as a deep feedforward net unrolled over T timesteps and applies backpropagation along that chain.",
        "formulas": [
            {
                "label": "Recurrent state",
                "latex": "h_t=f(h_{t-1},x_t;\\theta)",
                "explanation": "Hidden state carries memory across time.",
            },
            {
                "label": "Total gradient",
                "latex": "\\frac{\\partial\\mathcal{L}}{\\partial\\theta}=\\sum_{t=1}^{T}\\frac{\\partial\\mathcal{L}_t}{\\partial\\theta}",
                "explanation": "Loss terms at each step contribute; gradients share parameters θ.",
            },
            {
                "label": "Vanishing product",
                "latex": "\\frac{\\partial h_T}{\\partial h_t}=\\prod_{k=t+1}^{T}\\frac{\\partial h_k}{\\partial h_{k-1}}",
                "explanation": "Products of Jacobians shrink or explode — the classic RNN pathology.",
            },
        ],
    },
    "activation-functions": {
        "overview": "Pointwise nonlinearities break linearity so stacked layers can approximate nonlinear maps.",
        "formulas": [
            {
                "label": "Sigmoid / tanh",
                "latex": "\\sigma(x)=\\frac{1}{1+e^{-x}},\\quad \\tanh(x)=\\frac{e^{x}-e^{-x}}{e^{x}+e^{-x}}",
                "explanation": "Smooth, bounded; derivatives vanish in the tails (saturation).",
            },
            {
                "label": "Composition without nonlinearity",
                "latex": "W_2(W_1x)= (W_2W_1)x",
                "explanation": "Affine∘affine is affine — depth alone does not add expressivity.",
            },
        ],
    },
    "relu": {
        "overview": "A piecewise-linear activation that is cheap, sparse, and less saturating than sigmoid for positive inputs.",
        "formulas": [
            {
                "label": "Definition",
                "latex": "\\mathrm{ReLU}(x)=\\max(0,x)",
                "explanation": "Zero for negative pre-activations; identity otherwise.",
            },
            {
                "label": "Subgradient",
                "latex": "\\mathrm{ReLU}'(x)=\\mathbf{1}[x>0]\\quad(0\\text{ at }x=0\\text{ by convention})",
                "explanation": "Gradient is 0 or 1, avoiding sigmoid-style saturation for x>0.",
            },
        ],
    },
    "supervised-learning": {
        "overview": "Learn a predictor f_θ from labeled pairs by minimizing expected risk under a loss ℓ.",
        "formulas": [
            {
                "label": "Empirical risk",
                "latex": "\\hat{\\mathcal{R}}(\\theta)=\\frac{1}{N}\\sum_{i=1}^{N}\\ell\\bigl(f_\\theta(x_i),y_i\\bigr)",
                "explanation": "Cross-entropy for classification, MSE for regression are common choices of ℓ.",
            },
            {
                "label": "Optimization",
                "latex": "\\theta^{\\star}\\approx\\arg\\min_\\theta\\hat{\\mathcal{R}}(\\theta)",
                "explanation": "Solved approximately by (stochastic) gradient methods.",
            },
        ],
    },
    "unsupervised-learning": {
        "overview": "Learn structure from x alone — reconstruction, density estimation, or pretext tasks — without external labels y.",
        "formulas": [
            {
                "label": "Reconstruction objective",
                "latex": "\\min_\\theta\\;\\mathbb{E}_x\\bigl[\\|x-g_\\theta(x)\\|^2\\bigr]",
                "explanation": "Autoencoder-style: encoder–decoder g recovers the input.",
            },
            {
                "label": "Generative density",
                "latex": "\\max_\\theta\\;\\mathbb{E}_x[\\log p_\\theta(x)]",
                "explanation": "VAE/diffusion/GAN families approximate or sample from p(x).",
            },
        ],
    },
    "convolution": {
        "overview": "A linear filter with weight sharing and local receptive fields; discrete convolution / cross-correlation on grids.",
        "formulas": [
            {
                "label": "2D convolution (single channel)",
                "latex": "(K*X)_{i,j}=\\sum_{u,v}K_{u,v}\\,X_{i+u,j+v}",
                "explanation": "Same kernel K is reused at every spatial location.",
            },
            {
                "label": "Multi-channel",
                "latex": "Y_{i,j,c'}=\\sum_{c}\\sum_{u,v}K_{u,v,c,c'}\\,X_{i+u,j+v,c}",
                "explanation": "Each output channel mixes all input channels in a local window.",
            },
        ],
    },
    "pooling": {
        "overview": "Local downsampling that reduces spatial resolution and aggregates neighborhood statistics.",
        "formulas": [
            {
                "label": "Max / average pooling",
                "latex": "Y_{i,j}=\\max_{(u,v)\\in\\mathcal{N}_{i,j}}X_{u,v}\\quad\\text{or}\\quad \\mathrm{avg}(\\mathcal{N}_{i,j})",
                "explanation": "𝒩 is typically a 2×2 or 3×3 window with stride ≥ 2.",
            },
        ],
    },
    "dropout": {
        "overview": "Stochastic regularization: randomly mask units at train time; rescale at test time (or use inverted dropout).",
        "formulas": [
            {
                "label": "Train-time mask",
                "latex": "\\tilde{a}= \\frac{m\\odot a}{1-p},\\quad m_i\\sim\\mathrm{Bernoulli}(1-p)",
                "explanation": "Inverted dropout keeps expectation of a unchanged.",
            },
        ],
    },
    "batch-normalization": {
        "overview": "Normalize each channel using mini-batch mean/variance, then apply learnable scale and shift.",
        "formulas": [
            {
                "label": "Batch statistics",
                "latex": "\\hat{x}_i=\\frac{x_i-\\mu_\\mathcal{B}}{\\sqrt{\\sigma_\\mathcal{B}^2+\\varepsilon}},\\quad y_i=\\gamma\\hat{x}_i+\\beta",
                "explanation": "μ_ℬ, σ²_ℬ over the current mini-batch; γ, β are trained.",
            },
        ],
    },
    "layer-normalization": {
        "overview": "Normalize over the feature axis of a single token/example — independent of batch size.",
        "formulas": [
            {
                "label": "LayerNorm",
                "latex": "\\hat{x}=\\frac{x-\\mu}{\\sqrt{\\sigma^2+\\varepsilon}},\\quad y=\\gamma\\odot\\hat{x}+\\beta",
                "explanation": "μ, σ² computed across hidden dimensions for that token.",
            },
        ],
    },
    "residual-connections": {
        "overview": "A block learns a residual F so the output is an identity path plus a correction — easing optimization of deep stacks.",
        "formulas": [
            {
                "label": "Residual block",
                "latex": "y=x+F(x;\\theta)",
                "explanation": "Gradient ∂ℒ/∂x includes a direct +1 path through the skip.",
            },
        ],
    },
    "skip-connections": {
        "overview": "Long-range feature fusion (often concatenation) between encoder and decoder levels.",
        "formulas": [
            {
                "label": "U-Net style merge",
                "latex": "d^{(l)}=\\mathrm{Dec}\\bigl([e^{(l)};\\,u^{(l+1)}]\\bigr)",
                "explanation": "High-resolution encoder map e is concatenated with upsampled decoder features u.",
            },
        ],
    },
    "encoder-decoder": {
        "overview": "Factor a map x↦y into encode → latent/context → decode.",
        "formulas": [
            {
                "label": "Generic form",
                "latex": "z=\\mathrm{Enc}(x),\\quad \\hat{y}=\\mathrm{Dec}(z)\\quad(\\text{or }\\mathrm{Dec}(z,x)\\text{ with attention})",
                "explanation": "z may be a vector, a sequence of states, or a spatial feature volume.",
            },
        ],
    },
    "bottleneck": {
        "overview": "Force intermediate dimensionality d_mid ≪ d_in to cut compute or form a compressed code.",
        "formulas": [
            {
                "label": "1×1 channel squeeze",
                "latex": "\\mathbb{R}^{H\\times W\\times C}\\xrightarrow{1\\times1}\\mathbb{R}^{H\\times W\\times C'},\\quad C'\\ll C",
                "explanation": "Common in Inception / ResNet bottleneck blocks.",
            },
            {
                "label": "Latent code",
                "latex": "z\\in\\mathbb{R}^{k},\\quad k\\ll \\dim(x)",
                "explanation": "Autoencoder latent width as an information bottleneck.",
            },
        ],
    },
    "multi-scale": {
        "overview": "Combine receptive fields of different sizes so small and large structures are seen jointly.",
        "formulas": [
            {
                "label": "Inception-style branch sum",
                "latex": "y=\\big[\\,f_{1\\times1}(x);\\,f_{3\\times3}(x);\\,f_{5\\times5}(x);\\,\\mathrm{pool}(x)\\,\\big]",
                "explanation": "Parallel filters; outputs concatenated (or added) along channels.",
            },
        ],
    },
    "efficiency-scaling": {
        "overview": "Scale network depth d, width w, and input resolution r under a FLOPs/latency budget.",
        "formulas": [
            {
                "label": "Compound scaling (EfficientNet)",
                "latex": "d=\\alpha^\\phi,\\; w=\\beta^\\phi,\\; r=\\gamma^\\phi\\quad\\text{s.t. }\\alpha\\beta^2\\gamma^2\\approx 2",
                "explanation": "φ is a compound coefficient; α,β,γ fixed by grid search.",
            },
        ],
    },
    "region-proposal": {
        "overview": "Predict candidate boxes (objectness + box regression) before classifying them.",
        "formulas": [
            {
                "label": "Anchor regression",
                "latex": "t_x=(x-x_a)/w_a,\\; t_y=(y-y_a)/h_a,\\; t_w=\\log(w/w_a),\\; t_h=\\log(h/h_a)",
                "explanation": "RPN predicts offsets relative to anchors (x_a,y_a,w_a,h_a).",
            },
        ],
    },
    "sequential-modeling": {
        "overview": "Model distributions or maps over ordered tokens x_1…x_T where position matters.",
        "formulas": [
            {
                "label": "Autoregressive factorization",
                "latex": "p(x_{1:T})=\\prod_{t=1}^{T}p(x_t\\mid x_{<t})",
                "explanation": "Used by language models; RNNs/Transformers parameterize each factor.",
            },
        ],
    },
    "gating": {
        "overview": "Sigmoid (or similar) gates multiplicatively control what is written, forgotten, or read.",
        "formulas": [
            {
                "label": "LSTM forget / input / output",
                "latex": "f_t=\\sigma(W_f[h_{t-1},x_t]),\\; i_t=\\sigma(W_i[\\cdot]),\\; o_t=\\sigma(W_o[\\cdot])",
                "explanation": "Gates ∈ (0,1) scale candidate cell updates and outputs.",
            },
            {
                "label": "Cell update",
                "latex": "c_t=f_t\\odot c_{t-1}+i_t\\odot\\tilde{c}_t,\\quad h_t=o_t\\odot\\tanh(c_t)",
                "explanation": "Additive memory path helps gradients traverse many steps.",
            },
        ],
    },
    "attention": {
        "overview": "A query retrieves a soft weighted combination of values, with weights from compatibility with keys.",
        "formulas": [
            {
                "label": "Soft attention",
                "latex": "\\alpha_i=\\frac{\\exp(\\mathrm{score}(q,k_i))}{\\sum_j\\exp(\\mathrm{score}(q,k_j))},\\quad c=\\sum_i\\alpha_i v_i",
                "explanation": "Bahdanau score is often a small MLP; Luong uses dot products.",
            },
        ],
    },
    "self-attention": {
        "overview": "Every position in a sequence attends to every other via learned projections Q, K, V.",
        "formulas": [
            {
                "label": "Scaled dot-product",
                "latex": "\\mathrm{Attention}(Q,K,V)=\\mathrm{softmax}\\!\\left(\\frac{QK^{\\mathsf T}}{\\sqrt{d_k}}\\right)V",
                "explanation": "Scaling by √d_k keeps dot products from growing with key dimension.",
            },
            {
                "label": "Complexity",
                "latex": "\\mathcal{O}(n^2 d)\\text{ time/memory for length }n",
                "explanation": "Quadratic cost is the central practical trade-off.",
            },
        ],
    },
    "positional-encoding": {
        "overview": "Inject order into a set model (self-attention) that would otherwise be permutation-equivariant.",
        "formulas": [
            {
                "label": "Sinusoidal PE (original Transformer)",
                "latex": "PE_{(pos,2i)}=\\sin\\!\\frac{pos}{10000^{2i/d}},\\; PE_{(pos,2i+1)}=\\cos\\!\\frac{pos}{10000^{2i/d}}",
                "explanation": "Added to token embeddings; alternatives include learned or relative positions.",
            },
        ],
    },
    "autoregressive-generation": {
        "overview": "Decode one symbol at a time, conditioning on the prefix already produced.",
        "formulas": [
            {
                "label": "Next-token prediction",
                "latex": "x_t\\sim p_\\theta(\\cdot\\mid x_{<t}),\\quad \\mathcal{L}=-\\sum_t\\log p_\\theta(x_t\\mid x_{<t})",
                "explanation": "Teacher forcing uses gold prefixes at train time.",
            },
        ],
    },
    "pretraining": {
        "overview": "Optimize a scalable objective on broad data to obtain transferable parameters θ₀.",
        "formulas": [
            {
                "label": "Two-stage learning",
                "latex": "\\theta_0=\\arg\\min_\\theta\\mathcal{L}_{\\mathrm{pre}}(\\theta;\\mathcal{D}_{\\mathrm{wide}}),\\;\\theta^{\\star}=\\arg\\min_\\theta\\mathcal{L}_{\\mathrm{down}}(\\theta;\\mathcal{D}_{\\mathrm{task}})",
                "explanation": "Downstream step may be fine-tuning or frozen probing / prompting.",
            },
        ],
    },
    "transfer-learning": {
        "overview": "Reuse features or weights from a source task to improve a target task with less labeled data.",
        "formulas": [
            {
                "label": "Fine-tuning",
                "latex": "\\theta\\leftarrow\\theta_0-\\eta\\nabla_\\theta\\mathcal{L}_{\\mathrm{target}}(\\theta)",
                "explanation": "Start from pretrained θ₀; sometimes freeze early layers.",
            },
        ],
    },
    "tokenization": {
        "overview": "Map raw input to a sequence of tokens in a finite vocabulary (or fixed patch grid).",
        "formulas": [
            {
                "label": "Text embedding lookup",
                "latex": "x_{1:n}\\mapsto (e_{t_1},\\ldots,e_{t_n}),\\quad e_t\\in\\mathbb{R}^d",
                "explanation": "Subword IDs t_i from BPE/WordPiece; e_t are learned vectors.",
            },
            {
                "label": "ViT patches",
                "latex": "X\\in\\mathbb{R}^{H\\times W\\times C}\\mapsto \\bigl(x_p W_E\\bigr)_{p=1}^{N},\\; N=HW/P^2",
                "explanation": "Flatten P×P patches and project linearly to token dimension.",
            },
        ],
    },
    "message-passing": {
        "overview": "Iteratively update node states by aggregating transformed neighborhood messages.",
        "formulas": [
            {
                "label": "MPNN step",
                "latex": "m_v^{(t)}=\\!\\bigoplus_{u\\in\\mathcal{N}(v)}\\!M_t(h_v^{(t-1)},h_u^{(t-1)},e_{uv}),\\; h_v^{(t)}=U_t(h_v^{(t-1)},m_v^{(t)})",
                "explanation": "⊕ is sum/mean/max; M and U are neural maps (GCN/GAT/SAGE specialize this).",
            },
        ],
    },
    "graph-representation": {
        "overview": "Encode a graph G=(V,E) via adjacency/features so neural nets can consume it.",
        "formulas": [
            {
                "label": "Attributed graph",
                "latex": "A\\in\\{0,1\\}^{n\\times n},\\quad X\\in\\mathbb{R}^{n\\times d}",
                "explanation": "A is adjacency (or weighted); X holds node features.",
            },
            {
                "label": "Normalized Laplacian idea (GCN)",
                "latex": "\\tilde{A}=\\hat{D}^{-1/2}\\hat{A}\\hat{D}^{-1/2},\\;\\hat{A}=A+I",
                "explanation": "Symmetric normalization with self-loops — used in Kipf–Welling GCN.",
            },
        ],
    },
    "sampling": {
        "overview": "Replace full neighborhoods with random subsets so mini-batch GNN training scales.",
        "formulas": [
            {
                "label": "Fixed-size neighbor sample",
                "latex": "\\mathcal{N}_S(v)\\subset\\mathcal{N}(v),\\quad |\\mathcal{N}_S(v)|=k",
                "explanation": "GraphSAGE aggregates only the sampled neighbors each layer.",
            },
        ],
    },
    "variational-inference": {
        "overview": "Approximate an intractable posterior p(z|x) by a parametric q_φ(z|x) and maximize a lower bound on log p(x).",
        "formulas": [
            {
                "label": "ELBO",
                "latex": "\\log p_\\theta(x)\\ge \\mathbb{E}_{q_\\phi(z|x)}[\\log p_\\theta(x|z)]-\\mathrm{KL}\\bigl(q_\\phi(z|x)\\|p(z)\\bigr)",
                "explanation": "Reconstruction term minus KL regularizer toward the prior.",
            },
            {
                "label": "Reparameterization",
                "latex": "z=\\mu_\\phi(x)+\\sigma_\\phi(x)\\odot\\varepsilon,\\quad\\varepsilon\\sim\\mathcal{N}(0,I)",
                "explanation": "Makes the sampling path differentiable w.r.t. φ.",
            },
        ],
    },
    "adversarial-training": {
        "overview": "A two-player game: generator distribution p_g is pushed toward data p_data via a discriminator.",
        "formulas": [
            {
                "label": "Value function (Goodfellow GAN)",
                "latex": "\\min_G\\max_D\\;\\mathbb{E}_{x\\sim p_{\\mathrm{data}}}[\\log D(x)]+\\mathbb{E}_{z\\sim p_z}[\\log(1-D(G(z)))]",
                "explanation": "D is a binary classifier; G maps noise z to samples.",
            },
        ],
    },
    "generator-discriminator": {
        "overview": "Architectural split realizing the adversarial game: G: 𝒵→𝒳 and D: 𝒳→(0,1) (or a critic).",
        "formulas": [
            {
                "label": "Roles",
                "latex": "G_\\theta:\\mathcal{Z}\\to\\mathcal{X},\\quad D_\\psi:\\mathcal{X}\\to(0,1)",
                "explanation": "Training alternates (or simultaneous) updates of θ and ψ.",
            },
        ],
    },
    "diffusion-process": {
        "overview": "A fixed forward Markov chain adds Gaussian noise; a neural net learns the reverse denoising chain.",
        "formulas": [
            {
                "label": "Forward noising",
                "latex": "q(x_t|x_{t-1})=\\mathcal{N}\\!\\bigl(x_t;\\sqrt{1-\\beta_t}x_{t-1},\\beta_t I\\bigr)",
                "explanation": "β_t is the noise schedule; x_T is nearly isotropic Gaussian.",
            },
            {
                "label": "Closed form at step t",
                "latex": "x_t=\\sqrt{\\bar{\\alpha}_t}x_0+\\sqrt{1-\\bar{\\alpha}_t}\\,\\varepsilon,\\quad\\varepsilon\\sim\\mathcal{N}(0,I)",
                "explanation": "ᾱ_t=∏(1−β_s) lets you sample any t in one shot.",
            },
        ],
    },
    "score-matching": {
        "overview": "Train a network to predict score ∇_x log p(x) or — equivalently in DDPM — the noise ε that was added.",
        "formulas": [
            {
                "label": "Noise-prediction loss (DDPM)",
                "latex": "\\mathcal{L}=\\mathbb{E}_{x_0,\\varepsilon,t}\\bigl[\\|\\varepsilon-\\varepsilon_\\theta(x_t,t)\\|^2\\bigr]",
                "explanation": "ε_θ is typically a U-Net conditioned on timestep t.",
            },
            {
                "label": "Score link",
                "latex": "\\nabla_{x_t}\\log q(x_t|x_0)\\propto -\\varepsilon/\\sqrt{1-\\bar{\\alpha}_t}",
                "explanation": "Predicting ε is predicting (a scaled) score of the noisy marginal.",
            },
        ],
    },
    "contrastive-learning": {
        "overview": "Pull embeddings of positive pairs together and push negatives apart in a shared space.",
        "formulas": [
            {
                "label": "InfoNCE (CLIP-style)",
                "latex": "\\mathcal{L}=-\\log\\frac{\\exp(\\mathrm{sim}(u,v^+)/\\tau)}{\\sum_{v\\in\\mathcal{B}}\\exp(\\mathrm{sim}(u,v)/\\tau)}",
                "explanation": "τ is temperature; ℬ is the batch of candidates; sim is cosine similarity.",
            },
        ],
    },
}

# Slightly richer prose add-ons (appended if not already present)
DESC_EXTRA: dict[str, str] = {
    "backpropagation": " Formally it is reverse-mode AD on the computational graph of the network.",
    "self-attention": " Multi-head attention runs several QKV projections in parallel and concatenates their outputs.",
    "diffusion-process": " Sampling starts from x_T∼N(0,I) and iteratively applies the learned reverse transitions.",
    "variational-inference": " The gap between ELBO and true log-likelihood is the KL between q_φ and the true posterior.",
}


def main() -> None:
    mechanisms = json.loads(PATH.read_text(encoding="utf-8"))
    missing = []
    for mech in mechanisms:
        mid = mech["id"]
        if mid not in MATH:
            missing.append(mid)
            continue
        mech["math"] = MATH[mid]
        extra = DESC_EXTRA.get(mid)
        if extra and extra.strip() not in mech.get("description", ""):
            mech["description"] = mech["description"].rstrip() + extra
    if missing:
        raise SystemExit(f"Missing math for: {missing}")
    PATH.write_text(json.dumps(mechanisms, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Updated {len(mechanisms)} mechanisms → {PATH}")


if __name__ == "__main__":
    main()
