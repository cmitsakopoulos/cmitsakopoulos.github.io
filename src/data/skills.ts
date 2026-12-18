// Skill groups. Every skill listed here must be used by at least one project, coursework item or timeline entry:
// scripts/audit.mjs fails the build on orphans, so no skill is claimed without evidence.
// Skills are deliberately broad; the concrete methods and tools behind each one live in `tools` below.
export const pillars = [
  {
    id: 'immuno',
    title: 'Immunology & bioinformatics',
    skills: ['Immune repertoire analysis', 'Sequence analysis & phylogenetics', 'Genomics & statistical genetics', 'Metagenomics & proteomics'],
  },
  {
    id: 'ml',
    title: 'Statistics & machine learning',
    skills: ['Statistical modelling', 'Machine & deep learning', 'Unsupervised learning', 'Signal processing', 'Optimisation'],
  },
  {
    id: 'hpc',
    title: 'Data engineering & HPC',
    skills: ['Reproducible workflows', 'HPC & parallel computing', 'Databases', 'Big data'],
  },
  {
    id: 'swe',
    title: 'Software engineering',
    skills: ['Software design & testing', 'GUI & CLI tools', 'Distributed systems', 'Applied AI'],
  },
  {
    id: 'lang',
    title: 'Languages',
    skills: ['Python', 'R', 'Go', 'Rust', 'Kotlin & Swift', 'Dart / Flutter', 'C# / .NET', 'C'],
  },
  {
    id: 'comms',
    title: 'Communication',
    skills: ['Scientific writing', 'Science communication'],
  },
] as const;

/** The toolbox: concrete methods and tools behind a skill, shown when the skill is selected and on the CV. */
export const tools: Record<string, string> = {
  'Immune repertoire analysis': 'AIRR, TCR and antibody sequence analysis',
  'Sequence analysis & phylogenetics': 'BLAST, MAFFT, RAxML, IQ-TREE, ETE, iTOL, FastQC, fastp',
  'Genomics & statistical genetics': 'assembly, AUGUSTUS, RepeatMasker, bcftools, QUAST; linkage and SNP association',
  'Metagenomics & proteomics': 'microbiome profiling, multi-omics',
  'Statistical modelling': 'Bayesian and multivariate statistics, compositional data, stability selection, permutation tests',
  'Machine & deep learning': 'PyTorch, TensorFlow, autoencoders, autodiff written from scratch',
  'Unsupervised learning': 'HDBSCAN, spectral clustering, Similarity Network Fusion, PCA, graph methods',
  'Signal processing': 'FFT, mel and chroma features',
  'Optimisation': 'metaheuristics, combinatorial optimisation',
  'Reproducible workflows': 'Snakemake, Conda, checkpointing, provenance',
  'HPC & parallel computing': 'SLURM, joblib, multiprocessing, sparse matrices',
  'Databases': 'PostgreSQL, SQLite, MongoDB',
  'Big data': 'Spark, Hadoop',
  'Software design & testing': 'object-oriented design, golden and unit tests, release pipelines',
  'GUI & CLI tools': 'desktop interfaces, command-line tools',
  'Distributed systems': 'device sync, networking, conflict resolution',
  'Applied AI': 'LLM agents, MCP servers, OCR',
  'C': 'parallel programming, beginner',
  'Scientific writing': 'reports, dissertation, LaTeX',
};

export type Skill = (typeof pillars)[number]['skills'][number];
export const allSkills: string[] = pillars.flatMap((p) => [...p.skills]);
